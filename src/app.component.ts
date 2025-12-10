import { ChangeDetectionStrategy, Component, inject, signal, WritableSignal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GeminiService } from './services/gemini.service';
import { MemeTemplate } from './models/meme-template.model';
import { HttpClient } from '@angular/common/http';
import { catchError, map, of } from 'rxjs';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: true,
  imports: [CommonModule],
  providers: [GeminiService],
})
export class AppComponent implements OnInit {
  private geminiService = inject(GeminiService);
  private http = inject(HttpClient);

  selectedImage: WritableSignal<string | null> = signal(null);
  imageMimeType: WritableSignal<string> = signal('image/jpeg');
  captions = signal<string[]>([]);
  selectedCaption = signal<string>('');
  isLoading = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  trendingTemplates = signal<MemeTemplate[]>([
    { name: 'Distracted Boyfriend', url: 'https://i.imgflip.com/1ur9b0.jpg' },
    { name: 'Drake Hotline Bling', url: 'https://i.imgflip.com/30b1gx.jpg' },
    { name: 'Woman Yelling at a Cat', url: 'https://i.imgflip.com/3u27oc.jpg' },
    { name: 'Two Buttons', url: 'https://i.imgflip.com/1g8my4.jpg' },
    { name: 'Change My Mind', url: 'https://i.imgflip.com/24y43o.jpg' },
    { name: 'Is This A Pigeon?', url: 'https://i.imgflip.com/2xscjb.jpg' },
  ]);

  ngOnInit() {
    // Pre-select a default meme to showcase functionality
    this.selectTemplate(this.trendingTemplates()[0]);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.resetState();
      this.imageMimeType.set(file.type);
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.selectedImage.set(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }

  async selectTemplate(template: MemeTemplate): Promise<void> {
    this.resetState();
    this.isLoading.set(true);
    try {
      const base64Image = await this.urlToBase64(template.url);
      this.selectedImage.set(base64Image);
      // Assuming jpeg for templates from imgflip
      this.imageMimeType.set('image/jpeg');
    } catch (error) {
      console.error('Error loading template image:', error);
      this.errorMessage.set('Could not load the selected template. Please try another one.');
    } finally {
      this.isLoading.set(false);
    }
  }

  async generateCaptions(): Promise<void> {
    const image = this.selectedImage();
    if (!image) {
      this.errorMessage.set('Please select an image first.');
      return;
    }

    this.isLoading.set(true);
    this.captions.set([]);
    this.selectedCaption.set('');
    this.errorMessage.set(null);

    // remove data:image/jpeg;base64,
    const base64Data = image.split(',')[1];
    const mimeType = this.imageMimeType();

    try {
      const generatedCaptions = await this.geminiService.generateCaptions(base64Data, mimeType);
      this.captions.set(generatedCaptions);
      if(generatedCaptions.length > 0) {
        this.applyCaption(generatedCaptions[0]);
      }
    } catch (error) {
      console.error('Error generating captions:', error);
      this.errorMessage.set('The AI is stumped! Could not generate captions. Please try another image.');
    } finally {
      this.isLoading.set(false);
    }
  }

  applyCaption(caption: string): void {
    this.selectedCaption.set(caption);
  }

  resetState(): void {
    this.selectedImage.set(null);
    this.captions.set([]);
    this.selectedCaption.set('');
    this.errorMessage.set(null);
  }

  startOver(): void {
    this.resetState();
    // Select the default again for a consistent start
    this.selectTemplate(this.trendingTemplates()[0]);
  }

  private urlToBase64(url: string): Promise<string> {
    return new Promise((resolve, reject) => {
      this.http.get(url, { responseType: 'blob' }).pipe(
        map(blob => {
          const reader = new FileReader();
          reader.onloadend = () => {
            resolve(reader.result as string);
          };
          reader.onerror = (error) => {
            reject(error);
          };
          reader.readAsDataURL(blob);
        }),
        catchError(error => {
          reject(error);
          return of(null);
        })
      ).subscribe();
    });
  }
}
