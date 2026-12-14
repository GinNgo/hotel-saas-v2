import { Injectable } from '@angular/core';
import { initializeApp, getApps, FirebaseApp, FirebaseOptions } from 'firebase/app';
import {
  getAuth,
  Auth,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ConfirmationResult
} from 'firebase/auth';
import { environment } from '../../../environments/environment';

export interface SendOtpResult {
  success: boolean;
  isMock: boolean;
  phoneNumber: string;
  message?: string;
}

export interface VerifyOtpResult {
  success: boolean;
  idToken: string;
  phoneNumber: string;
}

@Injectable({ providedIn: 'root' })
export class FirebaseAuthService {
  private app: FirebaseApp | null = null;
  private auth: Auth | null = null;
  private recaptchaVerifier: RecaptchaVerifier | null = null;
  private confirmationResult: ConfirmationResult | null = null;
  private lastFormattedPhone: string = '';
  private isMockMode: boolean = false;

  constructor() {
    this.initFirebase();
  }

  private initFirebase(): void {
    try {
      const config = (environment as { firebase?: FirebaseOptions & { apiKey?: string } }).firebase;
      const isDemoConfig = !config?.apiKey || config?.apiKey === 'AIzaSyDemoKeyForHotelSaasDevTestOnly';

      if (!isDemoConfig) {
        this.app = getApps().length === 0 ? initializeApp(config) : getApps()[0];
        this.auth = getAuth(this.app);
        this.auth.useDeviceLanguage();
        this.isMockMode = false;
      } else if (!environment.production) {
        this.isMockMode = true;
      } else {
        this.isMockMode = false;
        this.app = null;
        this.auth = null;
      }
    } catch (err) {
      if (!environment.production) {
        console.warn('[FirebaseAuthService] Firebase init fallback to mock mode:', err);
        this.isMockMode = true;
      } else {
        console.error('[FirebaseAuthService] Firebase init failed in production:', err);
        this.isMockMode = false;
        this.app = null;
        this.auth = null;
      }
    }
  }

  /**
   * Chuẩn hóa số điện thoại quốc tế & Việt Nam sang định dạng E.164 (vd: +84..., +82..., +81...)
   */
  normalizePhoneNumber(phone: string, defaultDialCode = '+84'): string {
    const cleaned = (phone ?? '').replace(/[\s\-\.\(\)]/g, '');
    if (!cleaned) {
      return '';
    }

    // Bảo toàn nguyên vẹn số E.164 hợp lệ đã bắt đầu bằng '+' kèm chữ số (vd: +821012345678, +819012345678, +84912345678)
    if (cleaned.startsWith('+')) {
      const e164Digits = cleaned.slice(1).replace(/\D/g, '');
      return e164Digits ? `+${e164Digits}` : '';
    }

    const normalizedDial = defaultDialCode.trim().startsWith('+')
      ? `+${defaultDialCode.replace(/\D/g, '')}`
      : `+${defaultDialCode.replace(/\D/g, '') || '84'}`;

    const digits = cleaned.replace(/\D/g, '');
    if (!digits) {
      return '';
    }

    if (digits.startsWith('0')) {
      return `${normalizedDial}${digits.substring(1)}`;
    }

    if (normalizedDial === '+84' && digits.startsWith('84') && digits.length >= 11) {
      return `+${digits}`;
    }

    return `${normalizedDial}${digits}`;
  }

  /**
   * Chuyển đổi mã lỗi kỹ thuật từ SDK xác thực sang thông báo tiếng Việt thân thiện, có hướng dẫn hành động.
   * Tuyệt đối không gắn mã lỗi thô (auth/...) vào thông điệp hiển thị cho khách hàng.
   */
  mapFirebaseError(error: unknown): string {
    const errCode = (error as { code?: string } | null)?.code;
    if (errCode) {
      console.warn('[FirebaseAuth]', errCode);
    }

    const friendlyMessages: Record<string, string> = {
      'auth/quota-exceeded':
        'Dịch vụ gửi mã SMS OTP hiện tạm thời gián đoạn. Quý khách vui lòng đăng nhập bằng Google, Email hoặc liên hệ Hotline 1900 6868 để được hỗ trợ.',
      'auth/billing-not-enabled':
        'Dịch vụ gửi mã SMS OTP hiện tạm thời bảo trì. Quý khách vui lòng đăng nhập bằng Google, Email hoặc liên hệ Hotline 1900 6868 để được hỗ trợ.',
      'auth/invalid-app-credential':
        'Dịch vụ gửi mã SMS OTP hiện tạm thời gián đoạn. Quý khách vui lòng thử lại sau hoặc tiếp tục bằng Google / Email.',
      'auth/operation-not-allowed':
        'Phương thức xác thực SMS OTP hiện tạm thời bảo trì. Quý khách vui lòng tiếp tục bằng Google, Email hoặc gọi Hotline 1900 6868.',
      'auth/unauthorized-domain':
        'Cổng xác thực SMS chưa khả dụng trên tên miền hiện tại. Quý khách vui lòng đăng nhập bằng Google, Email hoặc liên hệ Hotline 1900 6868.',
      'auth/too-many-requests':
        'Bạn đã yêu cầu gửi mã OTP quá nhiều lần. Vui lòng đợi ít phút rồi thử lại, hoặc đăng nhập bằng Google / Email.',
      'auth/captcha-check-failed':
        'Xác minh bảo mật chưa hoàn tất. Vui lòng tải lại trang và thử lại, hoặc tiếp tục bằng Google / Email.',
      'auth/invalid-phone-number':
        'Số điện thoại chưa đúng định dạng. Vui lòng kiểm tra lại mã vùng quốc gia và số điện thoại.',
      'auth/invalid-verification-code':
        'Mã OTP xác thực không chính xác hoặc đã hết hạn. Vui lòng kiểm tra lại.',
      'auth/code-expired':
        'Mã OTP đã hết hiệu lực. Vui lòng bấm gửi lại mã mới.'
    };

    if (errCode && friendlyMessages[errCode]) {
      return friendlyMessages[errCode];
    }

    if (error instanceof Error && error.message && !/\bauth\/|Firebase|reCAPTCHA/i.test(error.message)) {
      return error.message;
    }

    return 'Không thể thực hiện xác thực SMS OTP lúc này. Quý khách vui lòng thử lại sau, đăng nhập bằng Google / Email hoặc gọi Hotline 1900 6868.';
  }

  /**
   * Khởi tạo hoặc lấy lại reCAPTCHA Invisible Verifier gắn vào container HTML element.
   */
  protected getOrCreateRecaptchaVerifier(containerId: string): RecaptchaVerifier | null {
    if (typeof window === 'undefined' || !this.auth) return null;

    if (this.recaptchaVerifier) {
      try {
        this.recaptchaVerifier.clear();
      } catch {
        // Ignored
      }
      this.recaptchaVerifier = null;
    }

    const containerEl = document.getElementById(containerId);
    if (!containerEl) {
      console.warn(`[FirebaseAuthService] Container #${containerId} not found in DOM.`);
      return null;
    }

    this.recaptchaVerifier = new RecaptchaVerifier(this.auth, containerId, {
      size: 'invisible',
      callback: () => {
        // reCAPTCHA solved - will proceed with phone auth
      },
      'expired-callback': () => {
        console.warn('[FirebaseAuthService] reCAPTCHA expired, user must retry');
      },
      'error-callback': () => {
        console.warn('[FirebaseAuthService] reCAPTCHA error callback');
      }
    });

    return this.recaptchaVerifier;
  }

  protected callSignInWithPhoneNumber(
    auth: Auth,
    formattedPhone: string,
    verifier: RecaptchaVerifier
  ): Promise<ConfirmationResult> {
    return signInWithPhoneNumber(auth, formattedPhone, verifier);
  }

  /**
   * Gửi mã SMS OTP tới số điện thoại người dùng thông qua Google Identity Platform.
   * Nếu ở môi trường dev mock, giả lập gửi OTP thành công với mã thử nghiệm 123456.
   */
  async sendPhoneOtp(
    rawPhone: string,
    containerId: string = 'recaptcha-container',
    defaultDialCode: string = '+84'
  ): Promise<SendOtpResult> {
    const formattedPhone = this.normalizePhoneNumber(rawPhone, defaultDialCode);
    this.lastFormattedPhone = formattedPhone;

    // Kịch bản Mock Mode (chỉ cho phép khi !environment.production)
    if (!environment.production && (this.isMockMode || !this.auth || formattedPhone.includes('000000') || formattedPhone.includes('999999'))) {
      this.isMockMode = true;
      this.confirmationResult = null;
      return {
        success: true,
        isMock: true,
        phoneNumber: formattedPhone,
        message: 'Đang ở chế độ mô phỏng Sandbox. Mã OTP thử nghiệm là: 123456'
      };
    }

    if (!this.auth) {
      throw new Error('Dịch vụ xác thực SMS OTP chưa sẵn sàng trên hệ thống. Vui lòng đăng nhập bằng Google, Email hoặc gọi Hotline 1900 6868.');
    }

    try {
      const verifier = this.getOrCreateRecaptchaVerifier(containerId);
      if (!verifier) {
        if (!environment.production) {
          // Fallback to mock mode if DOM container is missing in dev
          this.isMockMode = true;
          return {
            success: true,
            isMock: true,
            phoneNumber: formattedPhone,
            message: 'Đã chuyển sang chế độ mô phỏng Sandbox. Mã OTP thử nghiệm là: 123456'
          };
        }
        throw new Error('Không thể khởi tạo bước xác minh bảo mật. Vui lòng tải lại trang và thử lại.');
      }

      this.confirmationResult = await this.callSignInWithPhoneNumber(this.auth, formattedPhone, verifier);
      return {
        success: true,
        isMock: false,
        phoneNumber: formattedPhone,
        message: `Mã OTP xác thực gồm 6 chữ số đã được gửi tới ${formattedPhone} qua tin nhắn SMS.`
      };
    } catch (error: unknown) {
      const errCode = (error as { code?: string } | null)?.code;
      // Nếu gặp lỗi quota, billing hoặc operation-not-allowed ở dev, fallback sang dev mock để không gián đoạn demo
      if (
        !environment.production &&
        (errCode === 'auth/quota-exceeded' ||
          errCode === 'auth/billing-not-enabled' ||
          errCode === 'auth/invalid-app-credential' ||
          errCode === 'auth/operation-not-allowed')
      ) {
        console.warn('[FirebaseAuth]', errCode);
        this.isMockMode = true;
        return {
          success: true,
          isMock: true,
          phoneNumber: formattedPhone,
          message: 'Chế độ mô phỏng SMS Sandbox: Mã OTP thử nghiệm là 123456'
        };
      }
      throw new Error(this.mapFirebaseError(error));
    }
  }

  /**
   * Thẩm định mã 6 chữ số OTP và lấy Firebase ID Token từ Google Identity Platform.
   */
  async verifyPhoneOtp(otpCode: string): Promise<VerifyOtpResult> {
    const trimmedOtp = otpCode.trim();

    // Trường hợp mô phỏng Mock Token (chỉ cho phép khi !environment.production và chỉ chấp nhận mã thử nghiệm 123456)
    if (!environment.production && (this.isMockMode || !this.confirmationResult)) {
      if (trimmedOtp === '123456') {
        return {
          success: true,
          idToken: `dev-mock-token:${this.lastFormattedPhone}`,
          phoneNumber: this.lastFormattedPhone
        };
      }
      throw new Error('Mã OTP không chính xác. Trong chế độ thử nghiệm, vui lòng nhập mã 123456.');
    }

    if (!this.confirmationResult) {
      throw new Error('Phiên xác thực OTP chưa sẵn sàng hoặc đã hết hạn. Vui lòng gửi lại mã mới.');
    }

    try {
      const userCredential = await this.confirmationResult.confirm(trimmedOtp);
      const idToken = await userCredential.user.getIdToken();
      const verifiedPhone = userCredential.user.phoneNumber || this.lastFormattedPhone;

      return {
        success: true,
        idToken,
        phoneNumber: verifiedPhone
      };
    } catch (error: unknown) {
      throw new Error(this.mapFirebaseError(error));
    }
  }

  /**
   * Dọn dẹp reCAPTCHA và trạng thái khi đóng modal
   */
  reset(): void {
    if (this.recaptchaVerifier) {
      try {
        this.recaptchaVerifier.clear();
      } catch {
        // Ignored
      }
      this.recaptchaVerifier = null;
    }
    this.confirmationResult = null;
    this.lastFormattedPhone = '';
  }
}
