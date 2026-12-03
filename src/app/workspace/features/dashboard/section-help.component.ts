import { Component, Input, ViewEncapsulation } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-section-help',
  standalone: true,
  imports: [LucideAngularModule],
  template: `
    <button
      type="button"
      class="section-help-button"
      [attr.aria-label]="'About ' + label + ': ' + description"
      [attr.title]="description">
      <i-lucide name="circle-help" [size]="15" aria-hidden="true"></i-lucide>
    </button>
  `,
  styles: [`
    :host {
      display: inline-flex;
      flex: 0 0 auto;
      align-items: center;
      justify-content: center;
    }

    .section-help-button {
      display: inline-grid;
      width: 25px;
      height: 25px;
      place-items: center;
      padding: 0;
      border: 1px solid #e1e7ef;
      border-radius: 50%;
      background: #f8fafc;
      color: #78879b;
      cursor: help;
      transition: border-color 0.16s ease, background 0.16s ease, color 0.16s ease, transform 0.16s ease;
    }

    .section-help-button:hover,
    .section-help-button:focus-visible {
      transform: translateY(-1px);
      border-color: #efb78f;
      background: #fff5ed;
      color: #bf5b25;
    }

    .section-help-button:focus-visible {
      outline: 2px solid #db7841;
      outline-offset: 2px;
    }

    :host-context(.dark-surface) .section-help-button {
      border-color: #34425a;
      background: #202c41;
      color: #aab8ca;
    }

    :host-context(.dark-surface) .section-help-button:hover,
    :host-context(.dark-surface) .section-help-button:focus-visible {
      border-color: #b96d43;
      background: #332b2a;
      color: #ffb078;
    }

    @media (prefers-reduced-motion: reduce) {
      .section-help-button {
        transition: none;
      }

      .section-help-button:hover,
      .section-help-button:focus-visible {
        transform: none;
      }
    }
  `],
  encapsulation: ViewEncapsulation.None
})
export class SectionHelpComponent {
  @Input({ required: true }) label!: string;
  @Input({ required: true }) description!: string;
}
