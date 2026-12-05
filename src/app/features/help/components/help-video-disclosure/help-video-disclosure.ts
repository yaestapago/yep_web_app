import { ChangeDetectionStrategy, Component, input, model, signal } from '@angular/core';
import { LucidePlay } from '@lucide/angular';

import { Button, IconTile } from '../../../../shared/ui';
import { HelpVideo } from '../help-video/help-video';

let nextVideoId = 0;

@Component({
  selector: 'app-help-video-disclosure',
  imports: [Button, HelpVideo, IconTile, LucidePlay],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[hidden]': 'unavailable() || (waitForMedia() && !available())',
  },
  templateUrl: './help-video-disclosure.html',
  styleUrl: './help-video-disclosure.scss',
})
export class HelpVideoDisclosure {
  readonly video = input.required<{ src: string; captions?: string; poster?: string }>();
  readonly label = input.required<string>();
  readonly playLabel = input('Ver video');
  readonly closeLabel = input('Cerrar video');
  readonly waitForMedia = input(false);
  readonly expanded = model(false);

  protected readonly panelId = `help-video-panel-${nextVideoId++}`;
  protected readonly available = signal(false);
  protected readonly unavailable = signal(false);

  protected toggle(player: HelpVideo): void {
    if (this.expanded()) {
      player.pause();
      this.expanded.set(false);
      return;
    }

    this.expanded.set(true);
    player.play();
  }
}
