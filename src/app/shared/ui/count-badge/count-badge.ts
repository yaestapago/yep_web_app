import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'yep-count-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'img',
    '[attr.aria-label]': 'label()',
  },
  templateUrl: './count-badge.html',
  styleUrl: './count-badge.scss',
})
export class CountBadge {
  readonly count = input.required<number>();
  readonly label = input.required<string>();
}
