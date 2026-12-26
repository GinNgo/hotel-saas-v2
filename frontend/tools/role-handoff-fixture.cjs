// Serve the local Angular build on loopback with synthetic users, REST and SignalR.
// Run from frontend after npm ci and npm run build. No business requests leave the machine.
const path = require('path'),
  fs = require('fs'),
  http = require('http'),
  { randomUUID } = require('crypto'),
  { spawn } = require('child_process');
const root = path.resolve('dist/frontend/browser'),
  { Server: WebSocketServer } = require('ws');
if (!fs.existsSync(path.join(root, 'index.html')))
  throw Error('Run npm run build from frontend first');

const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'hotel-578-ui-'));
console.log('Evidence: ' + dir);
function getPublicAsset(name) {
  if (!/^(?:[\w-]+\/)*[\w.-]+\.(?:css|html|js|svg|woff2?|png|ico|webp)$/.test(name))
    throw Error('Unexpected asset path');
  return fs.promises.readFile(path.join(root, name));
}
const propertyId = randomUUID(),
  tenantId = randomUUID(),
  roomTypeId = randomUUID(),
  roomId = randomUUID(),
  resId = randomUUID(),
  guestKey = randomUUID();
const roomNumber = '708',
  roomTypeName = 'Deluxe',
  propertyName = 'Chi nhánh Quận 1',
  propertyCode = 'CN-Q1',
  now = () => new Date().toISOString(),
  createdAtUtc = now(),
  expiresAtUtc = new Date(Date.now() + 3600000).toISOString();
const property = {
  id: propertyId,
  propertyId,
  name: propertyName,
  propertyName,
  code: propertyCode,
  propertyCode,
  tenantId,
  status: 'Active',
  isActive: true,
  allowHourlyBooking: true,
  allowDailyBooking: true,
  allowOvernightBooking: true,
  maxHourlyHours: 5,
  bufferMinutes: 30,
  checkInTime: '14:00',
  checkOutTime: '12:00',
};
const type = {
  id: roomTypeId,
  name: roomTypeName,
  code: 'DLX',
  description: 'Deluxe',
  bedType: 'Double',
  maxOccupancy: 2,
  roomCount: 1,
  squareMeters: 30,
  basePrice: 500000,
  createdAtUtc,
};
const room = {
  id: roomId,
  roomId,
  roomNumber,
  roomTypeId,
  roomTypeName,
  propertyId,
  tenantId,
  floor: 1,
  status: 'Clean',
  housekeepingStatus: 'Clean',
  isAvailable: true,
};
const quote = {
  propertyId,
  roomTypeId,
  roomTypeName,
  rentalType: 'Overnight',
  totalAmount: 500000,
  currency: 'VND',
  expiresAtUtc,
  breakdown: [
    {
      category: 'Room',
      description: 'Tiền phòng 1 đêm',
      quantity: 1,
      amount: 500000,
      unitPrice: 500000,
    },
  ],
  appliedPolicies: property,
};
const paged = (...items) => ({
    items,
    totalCount: items.length,
    pageNumber: 1,
    page: 1,
    pageSize: 20,
    totalPages: 1,
    hasPreviousPage: false,
    hasNextPage: false,
  }),
  ok = (data) => ({ success: true, data });
const users = {},
  sessions = new Map(),
  env = {
    ...process.env,
    E2E_PROPERTY_ID: propertyId,
    E2E_FORBIDDEN_PROPERTY_ID: randomUUID(),
    E2E_ROOM_NUMBER: roomNumber,
    E2E_ROOM_TYPE: roomTypeName,
    E2E_ROLE_HANDOFF: 'true',
    E2E_ALLOW_MUTATIONS: 'true',
    E2E_START_LOCAL_SERVER: 'false',
    E2E_UI_REHEARSAL: 'true',
    E2E_SIMULATE_REC07: 'true',
    E2E_OWNER_OPERATIONS: 'false',
    E2E_UI_SCREENSHOTS: 'true',
    PLAYWRIGHT_OUTPUT_DIR: path.join(dir, 'browser'),
  };
for (const role of ['RECEPTIONIST', 'MANAGER', 'HOUSEKEEPER']) {
  const email = role.toLowerCase() + '@example.test',
    fullName = {
      RECEPTIONIST: 'Lê Minh Thư',
      MANAGER: 'Lê Hoàng Nam',
      HOUSEKEEPER: 'Nguyễn Bảo Anh',
    }[role],
    id = randomUUID(),
    globalRole = 'TenantStaff',
    staffRole = { HOUSEKEEPER: 'Housekeeper', RECEPTIONIST: 'Receptionist', MANAGER: 'Manager' }[
      role
    ];
  const user = {
    id,
    email,
    fullName,
    tenantId,
    globalRole,
    isEmailVerified: true,
    isPhoneVerified: true,
  };
  const permissions = JSON.stringify(
    role === 'HOUSEKEEPER'
      ? ['HOUSEKEEPING:7', 'ROOMS:1']
      : [
          'ROOMS:1',
          'PROPERTIES:1',
          'DASHBOARD:1',
          'RESERVATIONS:7',
          'ROOM_TYPES:1',
          'CHECK_IN_OUT:4',
          'GUESTS:7',
          'HOUSEKEEPING:1',
          role === 'MANAGER' ? 'PAYMENTS:7' : 'PAYMENTS:1',
        ],
  );
  const member = {
    id: randomUUID(),
    tenantId,
    propertyId,
    propertyCode,
    propertyName,
    tenantName: 'Khách sạn 578',
    tenantCode: 'TEST',
    roleName: role,
    staffRole,
    isTenantWide: false,
  };
  const accessToken =
    'fixture.' +
    Buffer.from(
      JSON.stringify({
        ...user,
        sub: id,
        exp: Math.floor(Date.now() / 1000) + 3600,
        permissions,
        propertyId,
        roleName: role,
        staffRole,
        scope: 'Property',
      }),
    ).toString('base64url') +
    '.local';
  users[role] = {
    user,
    accessToken,
    refreshToken: randomUUID(),
    expiresAtUtc,
    memberships: [member],
    currentContext: member,
  };
  sessions.set('Bearer ' + accessToken, role);
  env['E2E_' + role + '_EMAIL'] = email;
  env['E2E_' + role + '_PASSWORD'] = randomUUID() + 'A#7';
}
let booking, guest, shift, task, payment;
const hk = users.HOUSEKEEPER.user,
  manager = users.MANAGER.user;
const server = http.createServer(async (req, res) => {
  const p = new URL(req.url, 'http://127.0.0.1').pathname;
  const json = (obj, status = 200) => {
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'X-Correlation-Id': 'req-local-' + randomUUID(),
    });
    res.end(JSON.stringify(obj));
  };
  try {
    if (req.headers.host !== new URL(env.BASE_URL).host) return json({}, 403);
    if (p === '/health/ready')
      return json({ status: 'ready', database: 'connected', simulation: true });
    if (p.startsWith('/hubs/'))
      return json({
        negotiateVersion: 1,
        connectionId: randomUUID(),
        connectionToken: randomUUID(),
        availableTransports: [{ transport: 'WebSockets', transferFormats: ['Text', 'Binary'] }],
      });
    if (!p.startsWith('/api/')) {
      let file = path.join(root, p);
      if (!file.startsWith(root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile())
        file = path.join(root, 'index.html');
      if (req.method !== 'GET') return json({}, 405);
      const name = path.relative(root, file).split(path.sep).join('/');
      if (
        !/^[a-zA-Z0-9._/-]+$/.test(name) ||
        name.includes('..') ||
        !/[.](html|js|css|svg|woff2?|png|ico|webp)$/.test(name)
      )
        return json({}, 404);
      const content = await getPublicAsset(name);
      let ext = path.extname(file);
      res.writeHead(200, {
        'Content-Type':
          {
            '.html': 'text/html',
            '.js': 'text/javascript',
            '.css': 'text/css',
            '.svg': 'image/svg+xml',
            '.json': 'application/json',
            '.woff2': 'font/woff2',
          }[ext] || 'application/octet-stream',
        'Content-Security-Policy':
          "connect-src 'self' ws://127.0.0.1:*; img-src 'self' data:; font-src 'self' data:",
      });
      return res.end(content);
    }
    let data = '';
    for await (const chunk of req) data += chunk;
    const b = data ? JSON.parse(data) : {},
      post = req.method === 'POST',
      role = sessions.get(req.headers.authorization);

    if (p === '/api/auth/login' && post) {
      const account = Object.keys(users).find(
        (key) =>
          users[key].user.email === b.email && b.password === env['E2E_' + key + '_PASSWORD'],
      );
      return account ? json(users[account]) : json({}, 401);
    }
    if (p === '/api/banners/active') return json(ok([]));
    if (p === '/api/experience/features') return json(ok({}));
    if (p.endsWith('client-errors')) return json({}, 204);
    if (!role) return json({}, 401);
    if (p === '/api/auth/switch-context') return json(users[role]);
    if (p === '/api/auth/me/memberships') return json(users[role].memberships);
    if (req.headers['x-property-id'] === env.E2E_FORBIDDEN_PROPERTY_ID)
      return json({ errorCode: 'ERR_PROPERTY_FORBIDDEN' }, 403);
    if (role === 'HOUSEKEEPER' && /^\/api\/(payments|invoices)$/.test(p))
      return json({ errorCode: 'ERR_FORBIDDEN' }, 403);
    if (p === '/api/properties') return json([property]);
    if (p.startsWith('/api/properties/')) return json(ok(property));
    if (p === '/api/room-types') return json(paged(type));
    if (p === '/api/rooms') return json(paged(room));
    if (p === '/api/rooms/' + roomId) return json(room);
    if (p === '/api/locations/provinces') return json([]);
    if (p === '/api/quotes/calculate') return json(ok(quote));
    if (p === '/api/reservations/availability') return json([room]);
    if (p === '/api/reservations' && post) {
      booking = {
        ...quote,
        ...b,
        id: resId,
        roomId,
        roomNumber,
        tenantId,
        confirmationCode: 'RES-AB1234',
        status: 'Confirmed',
        createdAtUtc,
        checkInDate: b.checkInDate || b.startAtUtc.slice(0, 10),
        checkOutDate: b.checkOutDate || b.endAtUtc.slice(0, 10),
      };
      guest = {
        guestKey: 'email:' + b.guestEmail,
        id: guestKey,
        guestProfileId: guestKey,
        fullName: b.guestName,
        email: b.guestEmail,
        phoneNumber: '',
        totalBookings: 1,
        completedStays: 0,
        cancelledBookings: 0,
        totalSpent: 0,
        loyaltyTier: 'Standard',
        pointsBalance: 0,
        isVip: false,
        isBlacklisted: false,
      };
      return json(booking, 201);
    }
    if (p === '/api/reservations') return json(booking ? paged(booking) : paged());
    if (p === '/api/reservations/' + resId) return json(booking);
    if (p === '/api/reservations/' + resId + '/check-in' && post) {
      booking.status = 'CheckedIn';
      room.status = room.housekeepingStatus = 'Occupied';
      return json(booking);
    }
    if (p === '/api/guests/notes' && req.method === 'PUT') {
      if (!guest || b.guestKey !== guest.guestKey || typeof b.isBlacklisted !== 'boolean')
        return json({}, 400);
      guest.isBlacklisted = booking.isBlacklisted = b.isBlacklisted;
      return json(ok(true));
    }
    if (p === '/api/guests') return json(ok(paged(guest)));
    if (p === '/api/guests/history')
      return json(
        ok({
          profile: guest,
          bookings: [
            {
              ...booking,
              reservationId: resId,
              bookingCode: booking.confirmationCode,
              propertyName,
            },
          ],
        }),
      );
    if (p === '/api/reservations/' + resId + '/folio')
      return json({
        ...booking,
        reservationId: resId,
        statusName: booking.status,
        status: 3,
        isFullyPaid: !!payment,
        paidAmount: payment ? 500000 : 0,
        remainingBalance: payment ? 0 : 500000,
        payments: payment ? [payment] : [],
      });
    if (p.endsWith('/cashier-shifts/current'))
      return json(
        ok({
          hasActiveShift: shift?.status === 'Open',
          shift: shift?.status === 'Open' ? shift : null,
        }),
      );
    if (p.endsWith('/cashier-shifts/history')) return json(ok(shift ? paged(shift) : paged()));
    if (p.endsWith('/cashier-shifts/open')) {
      if (shift) return json({ errorCode: 'ERR_CASHIER_SHIFT_ALREADY_OPEN' }, 409);
      shift = {
        ...b,
        id: randomUUID(),
        propertyId,
        cashierName: manager.fullName,
        cashierUserId: manager.id,
        shiftCode: 'SH-001',
        openedAtUtc: now(),
        status: 'Open',
        expectedCashVnd: b.openingFloatVnd,
        cashRevenueVnd: 0,
        cashRefundPayoutVnd: 0,
      };
      return json(ok(shift), 201);
    }
    if (post && shift && p === '/api/cashier-shifts/' + shift.id + '/close') {
      Object.assign(shift, b, {
        status: 'Closed',
        closedAtUtc: now(),
        varianceVnd: b.actualCountedCashVnd - shift.expectedCashVnd,
      });
      return json(ok(shift));
    }
    if (p === '/api/payments' && post) {
      payment = {
        ...b,
        id: randomUUID(),
        paymentCode: 'PAY-001',
        method: 'Cash',
        status: 'Completed',
        createdAtUtc: now(),
        paidAtUtc: now(),
        guestName: booking.guestName,
        confirmationCode: booking.confirmationCode,
        roomNumber,
        currency: 'VND',
      };
      shift.cashRevenueVnd += b.amount;
      shift.expectedCashVnd += b.amount;
      return json(payment, 201);
    }
    if (p === '/api/payments') return json(payment ? paged(payment) : paged());
    if (p === '/api/reservations/' + resId + '/check-out' && post) {
      booking.status = 'CheckedOut';
      room.status = room.housekeepingStatus = 'Dirty';
      task = {
        id: randomUUID(),
        roomId,
        roomNumber,
        roomTypeName,
        floor: 1,
        priority: 'Normal',
        effectivePriority: 'Normal',
        roomStatus: 'Dirty',
        status: 'Pending',
        createdAtUtc: now(),
        updatedAtUtc: now(),
        notes: 'Dọn phòng ' + booking.confirmationCode,
      };
      for (const client of sockets.clients)
        if (client.readyState === 1)
          client.send(
            JSON.stringify({
              type: 1,
              target: 'ReceiveHousekeepingAlert',
              arguments: [
                {
                  propertyId,
                  roomNumber,
                  roomStatus: 'Dirty',
                  message: 'Phòng ' + roomNumber + ' đã hoàn tất trả phòng',
                  updatedAtUtc: now(),
                },
              ],
            }) + '\x1e',
          );
      return json(booking);
    }
    if (p === '/api/housekeeping/staff')
      return json([{ userId: hk.id, staffRole: 'Housekeeper', fullName: hk.fullName }]);
    if (p === '/api/housekeeping') return json(task ? [task] : []);
    if (post && task && p === '/api/housekeeping/' + task.id + '/claim') {
      Object.assign(task, {
        status: 'Claimed',
        assignedToUserId: hk.id,
        assignedToName: hk.fullName,
      });
      return json(task);
    }
    if (post && task && p === '/api/housekeeping/' + task.id + '/start') {
      room.status = room.housekeepingStatus = 'Cleaning';
      Object.assign(task, b, { status: 'InProgress', roomStatus: 'Cleaning', startedAtUtc: now() });
      return json(task);
    }
    if (post && task && p === '/api/housekeeping/' + task.id + '/complete') {
      room.status = room.housekeepingStatus = 'Clean';
      Object.assign(task, b, { status: 'Completed', roomStatus: 'Clean', completedAtUtc: now() });
      return json(task);
    }
    // The shell also requests unrelated dashboard and notification summaries.
    if (
      req.method === 'GET' &&
      [
        '/api/dashboard/summary',
        '/api/notifications',
        '/api/payments/shift-report',
        '/api/payments/summary',
      ].includes(p)
    )
      return json({ ...paged(), success: true, data: paged() });
    console.error('No synthetic response', req.method, p);
    return json({}, 404);
  } catch (e) {
    console.log('Fixture request failed', e.name);
    return json({}, 500);
  }
});
const sockets = new WebSocketServer({
  server,
  verifyClient: ({ origin }) => origin === env.BASE_URL,
});
sockets.on('connection', (c) => {
  c.on('message', (d) => {
    for (let m of d.toString().split('\x1e').filter(Boolean)) {
      let o;
      try {
        o = JSON.parse(m);
      } catch {
        c.close();
        return;
      }
      if (o.protocol) c.send('{}\x1e');
      if (o.invocationId)
        c.send(JSON.stringify({ type: 3, invocationId: o.invocationId }) + '\x1e');
    }
  });
});
server.listen(0, '127.0.0.1', () => {
  env.PLAYWRIGHT_BASE_URL = env.BASE_URL = 'http://127.0.0.1:' + server.address().port;
  env.PLAYWRIGHT_JSON_OUTPUT_FILE = path.join(dir, 'simulation-result.json');
  const cp = spawn(
    process.execPath,
    [
      'node_modules/@playwright/test/cli.js',
      'test',
      'role-handoff.spec.ts',
      '--reporter=list,json',
      '--retries=0',
    ],
    { env, stdio: 'inherit' },
  );
  cp.on('error', () => process.exit(1));
  cp.on('exit', (n) => process.exit(n ?? 1));
});
