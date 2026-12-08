import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { GuestProfileFormComponent, GuestProfileFormModel } from './guest-profile-form.component';

const PHONELESS_GUEST_FIXTURE: GuestProfileFormModel = {
  guestKey: 'email:phoneless.crm.e2e@example.test',
  fullName: 'Khách Không SĐT',
  phone: '',
  email: 'phoneless.crm.e2e@example.test',
  idType: 'CCCD',
  idNumber: '079095001234',
  nationality: 'Việt Nam',
  dateOfBirth: '1995-05-20',
  isVip: true,
  isBlacklisted: true,
  notes: 'Synthetic test profile only',
  totalStays: 4,
  totalSpentVnd: 8400000
};

describe('GuestProfileFormComponent (UI Prototype — Presentational)', () => {
  const createComponent = async (): Promise<ComponentFixture<GuestProfileFormComponent>> => {
    await TestBed.configureTestingModule({
      imports: [GuestProfileFormComponent]
    }).compileComponents();
    return TestBed.createComponent(GuestProfileFormComponent);
  };

  it('shows empty and loading states cleanly', async () => {
    const fixture = await createComponent();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="guest-profile-empty"]')).not.toBeNull();

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[data-testid="guest-profile-loading"]')).not.toBeNull();
  });

  it('masks CCCD preview, displays blacklist warning, supports phoneless guests, and emits normalized payload', async () => {
    const fixture = await createComponent();
    const saved: GuestProfileFormModel[] = [];
    fixture.componentInstance.saveRequested.subscribe((v) => saved.push(v));

    fixture.componentRef.setInput('profile', PHONELESS_GUEST_FIXTURE);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="guest-profile-prototype-banner"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="blacklist-warning-banner"]')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="gp-masked-id"]').textContent).toContain('********1234');

    fixture.componentInstance.email.set('  PHONELESS.CRM.E2E@EXAMPLE.TEST ');
    fixture.componentInstance.submit();

    expect(saved.length).toBe(1);
    expect(saved[0].phone).toBe('');
    expect(saved[0].email).toBe('phoneless.crm.e2e@example.test');
    expect(saved[0].isVip).toBe(true);
    expect(saved[0].isBlacklisted).toBe(true);
  });

  it('rejects invalid CCCD length and future date of birth while allowing flexible international passports', async () => {
    const fixture = await createComponent();
    fixture.componentRef.setInput('profile', PHONELESS_GUEST_FIXTURE);
    fixture.detectChanges();

    fixture.componentInstance.idType.set('CCCD');
    fixture.componentInstance.idNumber.set('12345');
    fixture.detectChanges();
    expect(fixture.componentInstance.validationError()).toContain('12');

    fixture.componentInstance.idType.set('Passport');
    fixture.componentInstance.idNumber.set('P99887766');
    fixture.componentInstance.dateOfBirth.set('2099-01-01');
    fixture.detectChanges();
    expect(fixture.componentInstance.validationError()).toContain('tương lai');

    fixture.componentInstance.dateOfBirth.set('1992-08-15');
    fixture.detectChanges();
    expect(fixture.componentInstance.validationError()).toBeNull();
  });

  it('hides plaintext ID document in readOnly mode without full-PII permission and resets dirty changes on resetForm', async () => {
    const fixture = await createComponent();
    fixture.componentRef.setInput('profile', PHONELESS_GUEST_FIXTURE);
    fixture.componentRef.setInput('readOnly', true);
    fixture.componentRef.setInput('canViewFullIdDocument', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="gp-idnumber"]')).toBeNull();
    const redactedText: string = fixture.nativeElement.querySelector('[data-testid="gp-redacted-id-box"]').textContent;
    expect(redactedText).toContain('********1234');
    expect(redactedText).not.toContain('079095001234');
    expect(fixture.nativeElement.querySelector('[data-testid="gp-save-btn"]')).toBeNull();

    fixture.componentRef.setInput('readOnly', false);
    fixture.detectChanges();
    fixture.componentInstance.fullName.set('Edited Temp Name');
    fixture.componentInstance.resetForm();
    expect(fixture.componentInstance.fullName()).toBe(PHONELESS_GUEST_FIXTURE.fullName);
  });
});
