import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthSessionService } from '../auth-session.service';
import {
  ApiService,
  PublicAiVisibilityCheckRequest,
  PublicAiVisibilityCheckResponse
} from '../api.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css']
})
export class HomeComponent implements OnInit {
  private readonly session = inject(AuthSessionService);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);

  publicAiCheckForm: PublicAiVisibilityCheckRequest = {
    businessName: '',
    websiteUrl: '',
    industryCategory: '',
    city: '',
    neighborhood: ''
  };
  publicAiCheckBusy = false;
  publicAiCheckError = '';
  publicAiCheckResult: PublicAiVisibilityCheckResponse | null = null;

  ngOnInit(): void {
    if (this.session.isAuthenticated()) {
      void this.router.navigate(['/dashboard']);
    }
  }

  runPublicAiVisibilityCheck(): void {
    this.publicAiCheckError = '';
    this.publicAiCheckResult = null;
    if (!this.publicAiCheckForm.businessName.trim() ||
        !this.publicAiCheckForm.websiteUrl.trim() ||
        !this.publicAiCheckForm.city.trim()) {
      this.publicAiCheckError = 'Business name, website URL, and city are required.';
      return;
    }

    this.publicAiCheckBusy = true;
    this.api.publicAiVisibilityCheck({
      ...this.publicAiCheckForm,
      businessName: this.publicAiCheckForm.businessName.trim(),
      websiteUrl: this.publicAiCheckForm.websiteUrl.trim(),
      industryCategory: this.publicAiCheckForm.industryCategory.trim(),
      city: this.publicAiCheckForm.city.trim(),
      neighborhood: this.publicAiCheckForm.neighborhood.trim()
    }).subscribe({
      next: result => {
        this.publicAiCheckResult = result;
        this.publicAiCheckBusy = false;
      },
      error: error => {
        const unavailable = error?.error as Partial<PublicAiVisibilityCheckResponse> | undefined;
        if (unavailable?.status === 'unavailable') {
          this.publicAiCheckResult = {
            status: 'unavailable',
            message: unavailable.message ?? 'No provider observations are available.',
            observations: Array.isArray(unavailable.observations) ? unavailable.observations : []
          };
          this.publicAiCheckBusy = false;
          return;
        }
        this.publicAiCheckError =
          error?.error?.detail ??
          error?.error?.error ??
          'The free visibility check is unavailable right now. No AI observations were created.';
        this.publicAiCheckBusy = false;
      }
    });
  }
}
