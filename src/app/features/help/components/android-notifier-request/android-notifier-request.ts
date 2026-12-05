import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { LucideSmartphone } from '@lucide/angular';

import { AuthSessionService } from '../../../../core/services/auth-session.service';
import { SUPPORT_WHATSAPP_URL } from '../../../../shared/constants/legal.constants';
import { Alert, Button, Input } from '../../../../shared/ui';
import { Modal } from '../../../../shared/ui/modal/modal';

const EMAIL_STORAGE_KEY = 'yep:android-notifier:play-email';

@Component({
  selector: 'app-android-notifier-request',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [ReactiveFormsModule, Alert, Button, Input, Modal, LucideSmartphone],
  templateUrl: './android-notifier-request.html',
})
export class AndroidNotifierRequest {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly session = inject(AuthSessionService);
  private readonly trigger = viewChild('trigger', { read: ElementRef<HTMLElement> });
  private readonly emailField = viewChild('emailField', { read: ElementRef<HTMLElement> });
  private readonly confirmation = viewChild('confirmation', { read: ElementRef<HTMLElement> });

  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  protected readonly form = new FormGroup({ email: this.email });
  protected readonly isOpen = signal(false);
  protected readonly requested = signal(false);

  protected openDialog(): void {
    this.form.reset({ email: this.rememberedEmail() });
    this.requested.set(false);
    this.isOpen.set(true);
    afterNextRender(
      { write: () => this.emailField()?.nativeElement.querySelector('input')?.focus() },
      {
        injector: this.injector,
      },
    );
  }

  protected closeDialog(): void {
    this.isOpen.set(false);
    this.trigger()?.nativeElement.querySelector('button')?.focus();
  }

  protected request(): void {
    const email = this.email.value.trim();
    this.email.setValue(email);
    this.email.markAsTouched();
    if (this.email.invalid) return;

    const business = this.session.activeMembership()?.businessAccount?.name?.trim();
    const businessName = business ? ` ${business}` : '';
    const message = `Hola YEP, quiero el notificador Android para mi negocio${businessName}. Mi correo de Google Play es ${email}.`;
    const url = `${SUPPORT_WHATSAPP_URL}?text=${encodeURIComponent(message)}`;
    this.document.defaultView?.open(url, '_blank', 'noopener,noreferrer');
    this.requested.set(true);
    afterNextRender(
      { write: () => this.confirmation()?.nativeElement.querySelector('button')?.focus() },
      {
        injector: this.injector,
      },
    );

    try {
      this.document.defaultView?.localStorage.setItem(EMAIL_STORAGE_KEY, email);
    } catch {
      // El correo sigue en el campo si el navegador bloquea el almacenamiento.
    }
  }

  private rememberedEmail(): string {
    try {
      return this.document.defaultView?.localStorage.getItem(EMAIL_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  }
}
