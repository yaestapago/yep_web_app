import { TestBed } from '@angular/core/testing';

import { CountBadge } from './count-badge';

describe('CountBadge', () => {
  it('muestra el número y le da un nombre accesible', () => {
    const fixture = TestBed.createComponent(CountBadge);
    fixture.componentRef.setInput('count', 3);
    fixture.componentRef.setInput('label', '3 pasos pendientes');
    fixture.detectChanges();

    const badge = fixture.nativeElement as HTMLElement;
    expect(badge.textContent?.trim()).toBe('3');
    expect(badge.getAttribute('aria-label')).toBe('3 pasos pendientes');
  });
});
