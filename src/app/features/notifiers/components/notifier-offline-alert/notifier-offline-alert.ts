import {
  Component,
  DestroyRef,
  computed,
  inject,
  input as defineInput,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import {
  OFFLINE_ALERT_MAX_PHONES,
  OFFLINE_ALERT_MINUTES,
  type Notifier,
  type NotifierOfflineAlert as OfflineAlertConfig,
} from '../../../../shared/models/notifier.models';
import { Button } from '../../../../shared/ui/button/button';
import { Checkbox } from '../../../../shared/ui/checkbox/checkbox';
import { PhoneInput, type PhoneInputValue } from '../../../../shared/ui/phone-input/phone-input';
import { Select, type SelectOption } from '../../../../shared/ui/select/select';
import { StatusChip } from '../../../../shared/ui/status-chip/status-chip';
import { Toggle } from '../../../../shared/ui/toggle/toggle';
import { formatDateTime } from '../../../../shared/utils/billing-format';
import { httpErrorMessage } from '../../../../shared/utils/http-error-message';
import { NotifiersApiService } from '../../services/notifiers-api.service';

/** "30 min", "1 hora", "4 horas". */
export function minutesLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = minutes / 60;
  return hours === 1 ? '1 hora' : `${hours} horas`;
}

/** Hora del día en formato Colombia: 0 → "12 a. m.", 21 → "9 p. m.". */
export function hourLabel(hour: number): string {
  const suffix = hour < 12 ? 'a. m.' : 'p. m.';
  const h = hour % 12 === 0 ? 12 : hour % 12;
  return `${h} ${suffix}`;
}

/** "573001234567" → "+57 300 123 4567" (los demás países, con su indicativo). */
export function phoneLabel(digits: string): string {
  const co = /^57(\d{3})(\d{3})(\d{4})$/.exec(digits);
  return co ? `+57 ${co[1]} ${co[2]} ${co[3]}` : `+${digits}`;
}

/** Resumen de la configuración guardada para la tarjeta. */
export function offlineAlertSummary(alert: OfflineAlertConfig | null | undefined): string {
  if (!alert?.enabled || alert.phones.length === 0) {
    return 'Si el celular se desconecta, solo lo verás en el panel.';
  }
  const who = alert.phones.map(phoneLabel).join(', ');
  const quiet =
    alert.quietStartHour !== null && alert.quietEndHour !== null
      ? ` No avisamos de ${hourLabel(alert.quietStartHour)} a ${hourLabel(alert.quietEndHour)}`
      : '';
  return `Le escribimos a ${who} si pasa ${minutesLabel(alert.afterMinutes)} sin conectarse.${quiet}`;
}

const HOUR_OPTIONS: SelectOption[] = Array.from({ length: 24 }, (_, hour) => ({
  id: String(hour),
  label: hourLabel(hour),
}));

/**
 * "Avisar por WhatsApp si se desconecta" en la tarjeta de un notificador de
 * celular. El dueño escoge a qué números (no tienen que ser el suyo), tras
 * cuánto tiempo sin señal y, si quiere, unas horas en las que no se avisa.
 * Se avisa una sola vez por cada caída.
 */
@Component({
  selector: 'app-notifier-offline-alert',
  imports: [Button, Checkbox, FormsModule, PhoneInput, Select, StatusChip, Toggle],
  templateUrl: './notifier-offline-alert.html',
  styleUrl: './notifier-offline-alert.scss',
})
export class NotifierOfflineAlert {
  private readonly api = inject(NotifiersApiService);
  private readonly destroyRef = inject(DestroyRef);

  readonly notifier = defineInput.required<Notifier>();
  /** Solo el dueño puede configurarlo. */
  readonly canManage = defineInput(false);
  readonly updated = output<Notifier>();

  readonly maxPhones = OFFLINE_ALERT_MAX_PHONES;
  readonly minuteOptions: SelectOption[] = OFFLINE_ALERT_MINUTES.map((minutes) => ({
    id: String(minutes),
    label: minutesLabel(minutes),
  }));
  readonly hourOptions = HOUR_OPTIONS;

  readonly visible = computed(() => this.notifier().type === 'phone_app');
  readonly config = computed(() => this.notifier().offlineAlert ?? null);
  readonly enabled = computed(() => this.config()?.enabled === true);
  readonly summary = computed(() => offlineAlertSummary(this.config()));
  readonly lastAlertLabel = computed(() => {
    const at = this.config()?.lastAlertAt;
    return at ? formatDateTime(at) : '';
  });

  // --- Formulario ---------------------------------------------------------
  readonly editing = signal(false);
  /** Un valor por campo de número: "+57…" (e164) o vacío. */
  readonly phones = signal<string[]>(['']);
  /** Validez de cada campo de número (lo informa yep-phone-input). */
  readonly phonesValid = signal<boolean[]>([true]);
  readonly afterMinutes = signal('30');
  readonly quietEnabled = signal(false);
  readonly quietStart = signal('21');
  readonly quietEnd = signal('6');

  readonly saving = signal(false);
  readonly testing = signal(false);
  readonly error = signal('');
  readonly info = signal('');

  /** Números listos para mandar: solo dígitos y sin vacíos ni repetidos. */
  readonly cleanPhones = computed(() => [
    ...new Set(
      this.phones()
        .map((phone) => phone.replace(/\D/g, ''))
        .filter(Boolean),
    ),
  ]);
  readonly canSave = computed(
    () =>
      this.cleanPhones().length > 0 &&
      this.phonesValid().every(Boolean) &&
      (!this.quietEnabled() || this.quietStart() !== this.quietEnd()),
  );

  onToggle(next: boolean): void {
    this.error.set('');
    this.info.set('');
    if (next) {
      this.openEditor();
      return;
    }
    this.editing.set(false);
    const current = this.config();
    if (current?.enabled) {
      this.save({ ...this.requestFrom(current), enabled: false });
    }
  }

  openEditor(): void {
    const current = this.config();
    const phones = current?.phones.length ? current.phones.map((p) => `+${p}`) : [''];
    this.phones.set(phones);
    this.phonesValid.set(phones.map(() => true));
    this.afterMinutes.set(String(current?.afterMinutes ?? 30));
    const hasQuiet = current?.quietStartHour != null && current?.quietEndHour != null;
    this.quietEnabled.set(hasQuiet);
    this.quietStart.set(String(hasQuiet ? current?.quietStartHour : 21));
    this.quietEnd.set(String(hasQuiet ? current?.quietEndHour : 6));
    this.error.set('');
    this.info.set('');
    this.editing.set(true);
  }

  cancel(): void {
    if (this.saving()) return;
    this.editing.set(false);
    this.error.set('');
  }

  onPhoneChange(index: number, value: PhoneInputValue): void {
    this.phones.update((list) => list.map((phone, i) => (i === index ? value.e164 : phone)));
  }

  onPhoneValid(index: number, valid: boolean): void {
    this.phonesValid.update((list) => list.map((ok, i) => (i === index ? valid : ok)));
  }

  addPhone(): void {
    if (this.phones().length >= this.maxPhones) return;
    this.phones.update((list) => [...list, '']);
    this.phonesValid.update((list) => [...list, true]);
  }

  removePhone(index: number): void {
    this.phones.update((list) => list.filter((_, i) => i !== index));
    this.phonesValid.update((list) => list.filter((_, i) => i !== index));
    if (this.phones().length === 0) {
      this.phones.set(['']);
      this.phonesValid.set([true]);
    }
  }

  submit(): void {
    if (!this.canSave()) return;
    this.save({
      enabled: true,
      phones: this.cleanPhones(),
      afterMinutes: Number(this.afterMinutes()),
      quietStartHour: this.quietEnabled() ? Number(this.quietStart()) : null,
      quietEndHour: this.quietEnabled() ? Number(this.quietEnd()) : null,
    });
  }

  sendTest(): void {
    this.error.set('');
    this.info.set('');
    this.testing.set(true);
    this.api
      .testOfflineAlert(this.notifier().id)
      .pipe(
        finalize(() => this.testing.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: ({ sent, failed }) =>
          failed > 0
            ? this.error.set(
                `Enviamos ${sent} de ${sent + failed} mensajes de prueba. Revisa los números que no llegaron.`,
              )
            : this.info.set('Listo. Revisa el WhatsApp de esos números.'),
        error: (error) => this.error.set(httpErrorMessage(error)),
      });
  }

  private requestFrom(config: OfflineAlertConfig) {
    return {
      enabled: config.enabled,
      phones: config.phones,
      afterMinutes: config.afterMinutes,
      quietStartHour: config.quietStartHour,
      quietEndHour: config.quietEndHour,
    };
  }

  private save(request: Parameters<NotifiersApiService['setOfflineAlert']>[1]): void {
    this.saving.set(true);
    this.api
      .setOfflineAlert(this.notifier().id, request)
      .pipe(
        finalize(() => this.saving.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (response) => {
          this.editing.set(false);
          this.updated.emit(response.notifier);
        },
        error: (error) => this.error.set(httpErrorMessage(error)),
      });
  }
}
