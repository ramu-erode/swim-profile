import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { SwimmerService } from '../../../core/services/swimmer.service';
import { GroupService } from '../../../core/services/group.service';
import { HeaderComponent } from '../../../shared/components/header/header.component';
import { BottomNavComponent } from '../../../shared/components/bottom-nav/bottom-nav.component';
import { STROKE_SPECIALTIES } from '../../../shared/models/swimmer.model';

@Component({
  selector: 'app-swimmer-form',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    HeaderComponent,
    BottomNavComponent
  ],
  templateUrl: './swimmer-form.component.html',
  styles: []
})
export class SwimmerFormComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private swimmerService = inject(SwimmerService);
  private groupService = inject(GroupService);
  private router = inject(Router);

  swimmerId = signal<string | null>(null);
  isEditMode = computed(() => !!this.swimmerId());

  // Form fields as signals
  name = signal('');
  dateOfBirth = signal('');
  group = signal('');
  jerseyNumber = signal<number | null>(null);
  strokeSpecialty = signal('');
  status = signal<'active' | 'inactive'>('active');
  profileImageUrl = signal<string | null>(null);

  // Group and stroke options
  readonly groupOptions = this.groupService.groupNames;
  strokeOptions = STROKE_SPECIALTIES;

  // Validation
  isValid = computed(() =>
    this.name().trim().length >= 2 &&
    this.group().length > 0
  );

  isSaving = signal(false);

  async ngOnInit() {
    // Check if we're in edit mode
    const id = this.route.snapshot.params['id'];
    if (id) {
      this.swimmerId.set(id);
      await this.loadSwimmer(id);
    }
  }

  async loadSwimmer(id: string): Promise<void> {
    try {
      const swimmer = await this.swimmerService.getById(id);
      if (swimmer) {
        this.name.set(swimmer.name);
        this.dateOfBirth.set(swimmer.dateOfBirth || '');
        this.group.set(swimmer.group || '');
        this.jerseyNumber.set(swimmer.jerseyNumber || null);
        this.strokeSpecialty.set(swimmer.strokeSpecialty || '');
        this.status.set(swimmer.status);
        this.profileImageUrl.set(swimmer.profileImageUrl || null);
      }
    } catch (error) {
      console.error('Error loading swimmer:', error);
    }
  }

  toggleStatus(): void {
    this.status.set(this.status() === 'active' ? 'inactive' : 'active');
  }

  async save(): Promise<void> {
    if (!this.isValid() || this.isSaving()) {
      return;
    }

    this.isSaving.set(true);

    try {
      const swimmer = {
        id: this.swimmerId() || undefined,
        name: this.name().trim(),
        dateOfBirth: this.dateOfBirth() || undefined,
        group: this.group(),
        jerseyNumber: this.jerseyNumber() || undefined,
        strokeSpecialty: this.strokeSpecialty() || undefined,
        status: this.status(),
        profileImageUrl: this.profileImageUrl() || undefined,
      };

      await this.swimmerService.save(swimmer);

      // Navigate back to list
      this.router.navigate(['/swimmers']);
    } catch (error) {
      console.error('Error saving swimmer:', error);
      this.isSaving.set(false);
    }
  }

  goBack(): void {
    this.router.navigate(['/swimmers']);
  }

  // Placeholder for image upload (to be implemented)
  uploadPhoto(): void {
    console.log('Photo upload not yet implemented');
    // TODO: Implement image upload in future version
  }
}
