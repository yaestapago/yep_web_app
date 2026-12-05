import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  model,
} from '@angular/core';
import { LucideCirclePlay, LucidePlay, LucideX } from '@lucide/angular';

import { Button } from '../../../../shared/ui/button/button';
import { HelpVideo } from '../help-video/help-video';

let nextVideoId = 0;

@Component({
  selector: 'app-help-video-disclosure',
  imports: [Button, HelpVideo, LucideCirclePlay, LucidePlay, LucideX],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.video-disclosure-host--inline]': 'variant() === "inline"',
    '[hidden]': 'variant() === "card" && !canShowVideo()',
  },
  templateUrl: './help-video-disclosure.html',
  styleUrl: './help-video-disclosure.scss',
})
export class HelpVideoDisclosure {
  readonly video = input.required<{ src: string; captions?: string; poster?: string }>();
  readonly label = input.required<string>();
  readonly variant = input<'card' | 'inline'>('card');
  readonly playLabel = input('Ver video');
  readonly closeLabel = input('Cerrar video');
  /** Duración visible junto a la acción, p. ej. «1:27». */
  readonly duration = input<string | undefined>(undefined);
  readonly waitForMedia = input(false);
  readonly expanded = model(false);

  protected readonly panelId = `help-video-panel-${nextVideoId++}`;
  protected readonly mediaState = linkedSignal({
    source: () => this.video().src,
    computation: (): 'pending' | 'available' | 'unavailable' => 'pending',
  });
  protected readonly canShowVideo = computed(() =>
    this.waitForMedia() ? this.mediaState() === 'available' : this.mediaState() !== 'unavailable',
  );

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
