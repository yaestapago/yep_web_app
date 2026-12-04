import { CommonModule } from '@angular/common';
import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import {
  LucideBuilding2,
  LucideCircleCheck,
  LucideCircleQuestionMark,
  LucideLogOut,
  LucideRefreshCw,
} from '@lucide/angular';
import { finalize } from 'rxjs';

import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { BusinessMembership, InvoiceRecipientType } from '../../../../shared/models/auth.models';
import type { AddressLocationValue } from '../../../../shared/models/geo.models';
import { AddressLocationSelect } from '../../../../shared/ui/address-location-select/address-location-select';
import { Alert } from '../../../../shared/ui/alert/alert';
import { Button } from '../../../../shared/ui/button/button';
import { Input } from '../../../../shared/ui/input/input';
import { Modal } from '../../../../shared/ui/modal/modal';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { PhoneInput, type PhoneInputValue } from '../../../../shared/ui/phone-input/phone-input';
import { businessNitError, normalizeBusinessNit } from '../../../../shared/utils/business-nit';
import { httpErrorMessage } from '../../../../shared/utils/http-error-message';
import { AuthApiService } from '../../../auth/services/auth-api.service';
import { HelpVideo } from '../../../help/components/help-video/help-video';
import { DeleteAccountCard } from '../../../settings/components/delete-account-card/delete-account-card';
import { BusinessAccountsApiService } from '../../services/business-accounts-api.service';

@Component({
  selector: 'app-onboarding-page',
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LucideBuilding2,
    LucideCircleCheck,
    LucideCircleQuestionMark,
    RouterLink,
    HelpVideo,
    LucideLogOut,
    LucideRefreshCw,
    AddressLocationSelect,
    Alert,
    Button,
    DeleteAccountCard,
    Input,
    Modal,
    PageHeader,
    PhoneInput,
  ],
  templateUrl: './onboarding.page.html',
  styleUrl: './onboarding.page.scss',
})
export class OnboardingPage {
  private readonly businessApi = inject(BusinessAccountsApiService);
  private readonly session = inject(AuthSessionService);
  private readonly authApi = inject(AuthApiService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly fb = inject(FormBuilder).nonNullable;

  readonly user = this.session.user;
  readonly pendingStaffMemberships = computed(() =>
    this.session.pendingMemberships().filter((membership) => membership.role === 'account_staff'),
  );
  readonly hasPendingStaffAccess = computed(() => this.pendingStaffMemberships().length > 0);
  readonly creatingBusiness = signal(false);
  readonly refreshingAccess = signal(false);
  readonly error = signal('');
  readonly success = signal('');

  /** Video explicativo (lo publica marketing en `public/assets/help/`). Si no carga, se oculta. */
  readonly explainer = {
    src: '/assets/help/yep-explicativo.mp4',
    captions: '/assets/help/yep-explicativo.es.vtt',
    poster: '/assets/help/yep-explicativo-poster.jpg',
  } as const;
  readonly explainerVisible = signal(true);

  /** Confirmación de cierre de sesión: esta página vive fuera del Shell. */
  readonly logoutModalOpen = signal(false);

  readonly businessForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    location: this.fb.control<AddressLocationValue | null>(null, [Validators.required]),
    address: ['', [Validators.required, Validators.minLength(4)]],
    phone: this.fb.control<PhoneInputValue | string | null>(null, [Validators.required]),
    invoiceRecipient: this.fb.control<InvoiceRecipientType>('owner'),
    nit: [''],
  });

  nitError(): string {
    const { nit, invoiceRecipient } = this.businessForm.controls;
    if (!nit.touched && !nit.dirty && !invoiceRecipient.dirty) {
      return '';
    }
    return businessNitError(nit.value, invoiceRecipient.value === 'business');
  }

  createBusiness(): void {
    this.error.set('');
    this.success.set('');

    const raw = this.businessForm.getRawValue();
    const nitInvalid = !!businessNitError(raw.nit, raw.invoiceRecipient === 'business');
    if (this.businessForm.invalid || nitInvalid) {
      this.businessForm.markAllAsTouched();
      return;
    }

    const nit = normalizeBusinessNit(raw.nit);
    this.creatingBusiness.set(true);
    this.businessApi
      .createBusinessAccount({
        name: raw.name,
        departmentCode: raw.location?.departmentCode ?? '',
        departmentName: raw.location?.departmentName ?? '',
        cityCode: raw.location?.cityCode ?? '',
        cityName: raw.location?.cityName ?? '',
        address: raw.address,
        phone: this.phoneValue(raw.phone),
        ...(nit ? { nit } : {}),
        invoiceRecipient: { type: raw.invoiceRecipient },
      })
      .pipe(
        finalize(() => this.creatingBusiness.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          const membership = {
            ...response.membership,
            businessAccount: response.membership.businessAccount ?? response.businessAccount,
          };

          this.session.updateMemberships(this.mergeMembership(membership));
          this.session.setActiveBusinessAccountId(response.businessAccount.id);
          this.success.set(`Negocio creado: ${response.businessAccount.name}.`);
          this.businessForm.reset();
          void this.router.navigate(['/businesses', response.businessAccount.id, 'business-data']);
        },
        error: (error) => this.error.set(httpErrorMessage(error)),
      });
  }

  refreshAccessStatus(): void {
    this.error.set('');
    this.success.set('');
    this.refreshingAccess.set(true);

    this.authApi
      .me()
      .pipe(
        finalize(() => this.refreshingAccess.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.session.updateUser(response.user);
          this.session.updateSubscription(response.subscription ?? null);
          this.session.updateMemberships(response.memberships);

          const approvedMembership = this.session.approvedMemberships()[0];
          if (approvedMembership) {
            this.session.setActiveBusinessAccountId(approvedMembership.businessAccountId);
            void this.router.navigate([
              '/businesses',
              approvedMembership.businessAccountId,
              'dashboard',
            ]);
            return;
          }

          this.success.set('Tu solicitud sigue pendiente de aprobación.');
        },
        error: (error) => this.error.set(httpErrorMessage(error)),
      });
  }

  // --- Cerrar sesión ---------------------------------------------------------
  // Esta página vive fuera del Shell (un usuario sin negocio aprobado no tiene
  // sidebar), así que necesita su propia salida para no quedar atrapado aquí.

  openLogout(): void {
    this.logoutModalOpen.set(true);
  }

  cancelLogout(): void {
    this.logoutModalOpen.set(false);
  }

  confirmLogout(): void {
    this.logoutModalOpen.set(false);
    this.authApi
      .logout()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.finishLogout(),
        error: () => this.finishLogout(),
      });
  }

  private finishLogout(): void {
    this.session.clearSession();
    void this.router.navigateByUrl('/login');
  }

  isBusinessInvalid(controlName: keyof typeof this.businessForm.controls): boolean {
    const control = this.businessForm.controls[controlName];
    return control.invalid && (control.dirty || control.touched);
  }

  pendingBusinessName(membership: BusinessMembership): string {
    return membership.businessAccount?.name?.trim() || 'este negocio';
  }

  pendingBusinessLocation(membership: BusinessMembership): string {
    const account = membership.businessAccount;
    return [account?.cityName, account?.departmentName].filter(Boolean).join(', ');
  }

  private mergeMembership(membership: BusinessMembership): BusinessMembership[] {
    const memberships = this.session.memberships();
    const existingIndex = memberships.findIndex((current) => current.id === membership.id);

    if (existingIndex === -1) {
      return [membership, ...memberships];
    }

    return memberships.map((current, index) => (index === existingIndex ? membership : current));
  }

  private phoneValue(value: PhoneInputValue | string | null): string {
    if (!value) {
      return '';
    }
    return typeof value === 'string' ? value : value.e164;
  }
}
