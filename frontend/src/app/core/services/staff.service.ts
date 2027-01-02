import { ListQueryService, ListOptions, DEFAULT_PAGE_SIZE } from './list-query.service';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  StaffMemberDto,
  AccessRoleDto,
  PermissionFunctionDto,
  RoleDetailDto,
  RolePermissionDto,
  CreateRoleRequest,
  UpdateRoleRequest,
  CreateStaffMemberRequest,
  UpdateStaffMemberRequest,
  StaffRoleCounts,
  parseStaffRole,
  StaffRole
} from '../models/staff.model';
import { ApiResponse, PagedResult } from '../models/api-response.model';
import {
  getVietnameseFunctionName,
  localizePermissionFunction,
  localizeRoleDetail,
  VIETNAMESE_ROLE_META
} from '../../features/staff/roles-management.utils';

export type StaffPageResult = PagedResult<StaffMemberDto> & {
  roleCounts?: StaffRoleCounts;
  accountCount?: number;
  canAssignTenantWide?: boolean;
  canManageOwners?: boolean;
  branchId?: string | null;
  excludedPropertyIds?: string[];
};

export type StaffSortField = 'fullName' | 'roleName' | 'propertyName' | 'isActive';

export interface GetStaffFilter extends ListOptions {
  sortBy?: StaffSortField;
  propertyId?: string;
  tenantWide?: boolean;
  staffRole?: StaffRole;
  isActive?: boolean;
  page?: number;
  pageSize?: number;
}

@Injectable({
  providedIn: 'root'
})
export class StaffService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/staff';

  private normalizePermissions(perms: RolePermissionDto[]): RolePermissionDto[] {
    return perms.map(p => ({
      ...p,
      functionName: getVietnameseFunctionName(p.functionCode, p.functionName),
      canRead: p.canRead !== undefined ? p.canRead : (p.actionMask & 1) !== 0,
      canCreate: p.canCreate !== undefined ? p.canCreate : (p.actionMask & 2) !== 0,
      canUpdate: p.canUpdate !== undefined ? p.canUpdate : (p.actionMask & 4) !== 0,
      canDelete: p.canDelete !== undefined ? p.canDelete : (p.actionMask & 8) !== 0,
      canApprove: p.canApprove !== undefined ? p.canApprove : (p.actionMask & 16) !== 0,
      canExport: p.canExport !== undefined ? p.canExport : (p.actionMask & 32) !== 0
    }));
  }

  getStaffMembers(filter?: GetStaffFilter): Observable<StaffPageResult> {
    let params = ListQueryService.params(filter);
    if (filter?.propertyId) params = params.set('propertyId', filter.propertyId);
    if (filter?.tenantWide !== undefined) params = params.set('tenantWide', filter.tenantWide);
    if (filter?.staffRole !== undefined) params = params.set('staffRole', filter.staffRole.toString());
    if (filter?.isActive !== undefined) params = params.set('isActive', filter.isActive.toString());

    const emptyPage: StaffPageResult = {
      items: [],
      totalCount: 0,
      page: filter?.page || 1,
      pageSize: filter?.pageSize || DEFAULT_PAGE_SIZE,
      totalPages: 0,
      hasPreviousPage: false,
      hasNextPage: false
    };

    return this.http
      .get<ApiResponse<StaffPageResult>>(this.baseUrl, { params })
      .pipe(map(res => {
        const page = res.data ?? emptyPage;
        return {
          ...page,
          items: page.items.map(member => ({
            ...member,
            staffRole: parseStaffRole(member.staffRole) ?? parseStaffRole(member.staffRoleName) ?? member.staffRole
          }))
        };
      }));
  }

  getRoles(): Observable<AccessRoleDto[]> {
    return this.http
      .get<ApiResponse<AccessRoleDto[]>>(`${this.baseUrl}/roles`)
      .pipe(
        map(res =>
          (res.data || []).map(r => {
            const meta = r.isSystemRole ? VIETNAMESE_ROLE_META[r.code.toUpperCase()] : undefined;
            return {
              ...r,
              name: meta ? meta.name : r.name,
              description: meta ? meta.description : r.description
            };
          })
        )
      );
  }

  getPermissionFunctions(): Observable<PermissionFunctionDto[]> {
    return this.http
      .get<ApiResponse<PermissionFunctionDto[]>>(`${this.baseUrl}/permissions/functions`)
      .pipe(map(res => (res.data || []).map(f => localizePermissionFunction(f))));
  }

  getRolesWithPermissions(): Observable<RoleDetailDto[]> {
    return this.http
      .get<ApiResponse<RoleDetailDto[]>>(`${this.baseUrl}/roles/detailed`)
      .pipe(
        map(res =>
          (res.data || []).map(r =>
            localizeRoleDetail({
              ...r,
              permissions: this.normalizePermissions(r.permissions || [])
            })
          )
        )
      );
  }

  createRole(request: CreateRoleRequest): Observable<RoleDetailDto> {
    return this.http
      .post<ApiResponse<RoleDetailDto>>(`${this.baseUrl}/roles`, request)
      .pipe(
        map(res => {
          const created = res.data!;
          return localizeRoleDetail({
            ...created,
            permissions: this.normalizePermissions(created.permissions || [])
          });
        })
      );
  }

  updateRole(id: string, request: UpdateRoleRequest): Observable<RoleDetailDto> {
    return this.http
      .put<ApiResponse<RoleDetailDto>>(`${this.baseUrl}/roles/${id}`, request)
      .pipe(
        map(res => {
          const updated = res.data!;
          return localizeRoleDetail({
            ...updated,
            permissions: this.normalizePermissions(updated.permissions || [])
          });
        })
      );
  }

  deleteRole(id: string): Observable<boolean> {
    return this.http
      .delete<ApiResponse<unknown>>(`${this.baseUrl}/roles/${id}`)
      .pipe(map(res => res.success));
  }

  createStaffMember(payload: CreateStaffMemberRequest): Observable<StaffMemberDto> {
    return this.http
      .post<ApiResponse<StaffMemberDto>>(this.baseUrl, payload)
      .pipe(map(res => res.data!));
  }

  updateStaffMember(id: string, payload: UpdateStaffMemberRequest): Observable<StaffMemberDto> {
    return this.http
      .put<ApiResponse<StaffMemberDto>>(`${this.baseUrl}/${id}`, payload)
      .pipe(map(res => res.data!));
  }

  restoreInheritance(id: string): Observable<boolean> {
    return this.http
      .post<ApiResponse<boolean>>(this.baseUrl + '/' + id + '/restore-inheritance', {})
      .pipe(map(res => res.success));
  }

  deleteStaffMember(id: string): Observable<boolean> {
    return this.http
      .delete<ApiResponse<unknown>>(`${this.baseUrl}/${id}`)
      .pipe(map(res => res.success));
  }
}
