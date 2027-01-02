import '@angular/compiler';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of, Subject } from 'rxjs';
import { describe, expect, it, vi } from 'vitest';
import { SocialAuthService } from '../../../core/services/social-auth.service';
import { AuthService } from '../../../core/services/auth.service';
import { Ward } from '../../../core/models/location.model';
import { LocationService } from '../../../core/services/location.service';
import { PartnerRegisterPage } from './partner-register.page';

describe('Partner registration with Google', () => {
  function setup() {
    const result = new Subject<{ user: { email: string; fullName: string } }>();
    const googleLogin = vi.fn(() => result.asObservable());
    const partnerRegister = vi.fn(() => of({ success: true, data: { message: 'Đăng ký thành công' } }));
    TestBed.configureTestingModule({
      imports: [PartnerRegisterPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { isLoggedIn: false, currentUser: null, googleLogin, partnerRegister } },
        { provide: SocialAuthService, useValue: { renderGoogleButton: vi.fn(async () => false) } },
        { provide: LocationService, useValue: { getProvinces: () => of([]), getWards: () => of([]) } }
      ]
    });
    const fixture = TestBed.createComponent(PartnerRegisterPage);
    fixture.detectChanges();
    return { fixture, page: fixture.componentInstance, result, googleLogin, partnerRegister };
  }

  it('only shows wards for the latest selected province', () => {
    const { page } = setup();
    const first = new Subject<Ward[]>();
    const second = new Subject<Ward[]>();
    vi.spyOn(TestBed.inject(LocationService), 'getWards')
      .mockReturnValueOnce(first).mockReturnValueOnce(second);
    page.onProvinceChange('79');
    page.onProvinceChange('01');
    second.next([{ code: '00070', name: 'Phường Hoàn Kiếm', type: 'phường', provinceCode: '01', provinceName: 'Thành phố Hà Nội' }]);
    first.next([{ code: '26740', name: 'Phường Sài Gòn', type: 'phường', provinceCode: '79', provinceName: 'Thành phố Hồ Chí Minh' }]);
    expect(page.wards().map(w => w.code)).toEqual(['00070']);
    page.onProvinceChange('');
    second.next([]);
    expect(page.wards()).toEqual([]);
    expect(page.wardsLoading()).toBe(false);
    expect(page.registerForm.controls.wardCode.disabled).toBe(true);
  });

  it('keeps property details and submits the signed-in owner without a password', () => {
    const { fixture, page, result, googleLogin, partnerRegister } = setup();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelector('app-google-auth-button')).not.toBeNull();
    page.registerForm.patchValue({
      propertyName: 'An Hotel', address: '25 Hàng Bè', phoneNumber: '0912345678',
      password: 'Temporary123!', confirmPassword: 'Temporary123!'
    });
    page.handleGoogleCredential('google-id');
    page.handleGoogleCredential('duplicate');
    expect(googleLogin).toHaveBeenCalledTimes(1);
    expect(googleLogin).toHaveBeenCalledWith('google-id', false);
    result.next({ user: { email: 'owner@example.test', fullName: 'Chủ cơ sở' } });
    result.complete();
    fixture.detectChanges();
    expect(host.querySelector<HTMLInputElement>('#email')?.readOnly).toBe(true);
    expect(host.querySelector('#password')).toBeNull();
    expect(page.registerForm.getRawValue()).toMatchObject({
      email: 'owner@example.test', fullName: 'Chủ cơ sở', propertyName: 'An Hotel',
      password: '', confirmPassword: ''
    });
    page.registerForm.patchValue({ provinceCode: '01', wardCode: '00001' });
    page.switchAccount.set(true);
    page.onSubmit();
    expect(partnerRegister).not.toHaveBeenCalled();
    page.switchAccount.set(false);
    page.onSubmit();
    expect(partnerRegister).toHaveBeenCalledWith(expect.objectContaining({
      email: 'owner@example.test', password: '', propertyName: 'An Hotel'
    }));
    expect(page.successMessage()).toBe('Đăng ký thành công');
  });

  it('preserves the password form and lets the user retry when Google returns no credential', () => {
    const { page, googleLogin } = setup();
    page.handleGoogleCredential(undefined);
    expect(page.errorMessage()).toContain('Google');
    expect(page.googleBusy()).toBe(false);
    expect(page.registerForm.controls.password.enabled).toBe(true);
    expect(googleLogin).not.toHaveBeenCalled();
    page.handleGoogleCredential('next-attempt');
    expect(googleLogin).toHaveBeenCalledOnce();
  });
});
