import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { LucideLightbulb, LucideTriangleAlert } from '@lucide/angular';

import type { HelpBlock } from '../../content/help.models';
import { AndroidNotifierRequest } from '../android-notifier-request/android-notifier-request';
import { HelpRichText } from '../help-rich-text/help-rich-text';
import { HelpVideo } from '../help-video/help-video';

/** Pinta los bloques de una sección de guía (párrafo, pasos, lista, consejo, aviso y video). */
@Component({
  selector: 'app-help-blocks',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [AndroidNotifierRequest, HelpRichText, HelpVideo, LucideLightbulb, LucideTriangleAlert],
  templateUrl: './help-blocks.html',
  styleUrl: './help-blocks.scss',
})
export class HelpBlocks {
  readonly blocks = input.required<HelpBlock[]>();
  /** Título de la guía, para nombrar los videos. */
  readonly articleTitle = input('');
}
