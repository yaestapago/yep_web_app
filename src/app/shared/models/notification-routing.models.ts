export interface NotificationRoutingRule {
  id: string;
  accountId: string;
  bankId: string;
  bankAccountIds: string[];
  /** Vacío = todas las llaves, salvo que `directOnly` esté en `true`. */
  breBKeys: string[];
  /**
   * Solo pagos directos (sin llave Bre-B). Opcional: un backend anterior no lo
   * manda y entonces vale `false`.
   */
  directOnly?: boolean;
  recipientPhone: string;
  recipientUserId?: string;
  locationId?: string;
  priority: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNotificationRoutingRequest {
  bankId: string;
  bankAccountIds?: string[];
  breBKeys?: string[];
  directOnly?: boolean;
  recipientPhone: string;
  recipientUserId?: string;
  locationId?: string;
  priority?: number;
}

export type UpdateNotificationRoutingRequest =
  Partial<CreateNotificationRoutingRequest>;

export interface NotificationRoutingRulesResponse {
  rules: NotificationRoutingRule[];
}

export interface NotificationRoutingRuleResponse {
  rule: NotificationRoutingRule;
}

export interface DeleteNotificationRoutingResponse {
  deleted: boolean;
  id: string;
}
