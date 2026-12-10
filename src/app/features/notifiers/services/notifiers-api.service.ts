import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../../../environments/environment';
import {
  CreateNotifierRequest,
  DeleteNotifierResponse,
  NotifierDiagnosticsResponse,
  NotifierResponse,
  NotifiersResponse,
  SetOfflineAlertRequest,
  SetSmsRelayRequest,
  UpdateNotifierRequest,
} from '../../../shared/models/notifier.models';

@Injectable({ providedIn: 'root' })
export class NotifiersApiService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  list(): Observable<NotifiersResponse> {
    return this.http.get<NotifiersResponse>(`${this.apiUrl}/notifiers`);
  }

  get(id: string): Observable<NotifierResponse> {
    return this.http.get<NotifierResponse>(`${this.apiUrl}/notifiers/${id}`);
  }

  create(request: CreateNotifierRequest): Observable<NotifierResponse> {
    return this.http.post<NotifierResponse>(`${this.apiUrl}/notifiers`, request);
  }

  update(id: string, request: UpdateNotifierRequest): Observable<NotifierResponse> {
    return this.http.patch<NotifierResponse>(`${this.apiUrl}/notifiers/${id}`, request);
  }

  remove(id: string): Observable<DeleteNotifierResponse> {
    return this.http.delete<DeleteNotifierResponse>(`${this.apiUrl}/notifiers/${id}`);
  }

  activate(id: string): Observable<NotifierResponse> {
    return this.http.post<NotifierResponse>(`${this.apiUrl}/notifiers/${id}/activate`, {});
  }

  deactivate(id: string): Observable<NotifierResponse> {
    return this.http.post<NotifierResponse>(`${this.apiUrl}/notifiers/${id}/deactivate`, {});
  }

  unpair(id: string): Observable<NotifierResponse> {
    return this.http.post<NotifierResponse>(`${this.apiUrl}/notifiers/${id}/unpair`, {});
  }

  /** Respaldo por SMS (solo celular, solo dueño). Activarlo exige `consentVersion`. */
  setOfflineAlert(id: string, request: SetOfflineAlertRequest): Observable<NotifierResponse> {
    return this.http.patch<NotifierResponse>(
      `${this.apiUrl}/notifiers/${id}/offline-alert`,
      request,
    );
  }

  /** Manda un WhatsApp de prueba a los números guardados del aviso. */
  testOfflineAlert(id: string): Observable<{ sent: number; failed: number }> {
    return this.http.post<{ sent: number; failed: number }>(
      `${this.apiUrl}/notifiers/${id}/offline-alert/test`,
      {},
    );
  }

  setSmsRelay(id: string, request: SetSmsRelayRequest): Observable<NotifierResponse> {
    return this.http.patch<NotifierResponse>(`${this.apiUrl}/notifiers/${id}/sms-relay`, request);
  }

  /**
   * Diagnóstico de captura del celular emparejado: foto actual, línea de tiempo
   * completa (~24 h) y los últimos reportes que mandó la app (máx. 5).
   */
  diagnostics(id: string): Observable<NotifierDiagnosticsResponse> {
    return this.http.get<NotifierDiagnosticsResponse>(`${this.apiUrl}/notifiers/${id}/diagnostics`);
  }
}
