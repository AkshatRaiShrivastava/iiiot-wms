
import { CommonModule, NgIf } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { CheckboxModule } from 'primeng/checkbox';
import { InputTextModule } from 'primeng/inputtext';
import { MessageModule } from 'primeng/message';
import { PasswordModule } from 'primeng/password';
import { ProgressSpinnerModule } from 'primeng/progressspinner';
import { RippleModule } from 'primeng/ripple';


import { MessageService } from 'primeng/api';
import { first } from 'rxjs';
import { AuthenticationService } from '../../_services/authentication.service';
import { LayoutService } from '../../layout/service/layout.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, NgIf, ButtonModule, CheckboxModule, InputTextModule, PasswordModule, FormsModule, ReactiveFormsModule, RouterModule, RippleModule, ProgressSpinnerModule, CardModule, MessageModule],
    providers: [MessageService],
    templateUrl: './login.component.html'
})
export class Login implements OnInit {
    loginForm!: FormGroup;
    submitted: boolean = false;
    loading: boolean = false;
    forgetEmailPopup: boolean = false;
    error: any;
    forgetEmail: any;

    features = [
        { icon: 'pi-box',           title: 'Raw Material Tracking',     desc: 'Lot-wise QC, heat no., grade & consumption traceability.',  color: 'bg-indigo-500'  },
        { icon: 'pi-sitemap',       title: 'Production Traceability',   desc: 'End-to-end traceability from billet to finished part.',      color: 'bg-violet-500'  },
        { icon: 'pi-chart-line',    title: 'Sales Forecasting',         desc: 'Demand planning and MPS-driven production alignment.',       color: 'bg-sky-500'     },
        { icon: 'pi-wifi',          title: 'IoT Monitoring',            desc: 'Real-time machine data, OEE, and sensor integration.',       color: 'bg-emerald-500' },
        { icon: 'pi-check-square',  title: 'Quality Management',        desc: 'Inspection, non-conformance, and corrective actions.',       color: 'bg-amber-500'   },
        { icon: 'pi-cog',           title: 'Production Planning',       desc: 'Work orders, scheduling, and capacity management.',          color: 'bg-rose-500'    },
    ];

    constructor(
        public layoutService: LayoutService,
        private authenticationService: AuthenticationService,
        private formBuilder: FormBuilder,

        private messageService: MessageService,
        private route: ActivatedRoute,
        private router: Router,
    ) { }

    ngOnInit(): void {
        this.loginForm = this.formBuilder.group({
            username: [""],
            password: [""]
        });
    }
    get f() {
        return this.loginForm.controls;
    }
    onSubmit() {
        this.submitted = true;

        if (this.loginForm.invalid) {
            return;
        }
        this.loading = true;

        var command = {
            UserId: this.f['username'].value ? this.f['username'].value : null,
            Password: this.f['password'].value ? this.f['password'].value : null,
        };

        this.authenticationService
            .login(command)
            .pipe(first())
            .subscribe(
                (data: any) => {
                    this.loading = false;
                    this.router.navigate(['/dashboard']);
                    return;

                },
                (error: any) => {
                    this.error = error?.error;
                    let detail = '';
                    // Handle Angular HttpErrorResponse with error property
                    if (error && typeof error === 'object' && error.error) {
                        if (Array.isArray(error.error) && error.error.length > 0) {
                            detail = error.error[0];
                        } else if (typeof error.error === 'string') {
                            detail = error.error;
                        } else if (typeof error.error === 'object') {
                            detail = error.error.Message || error.error.message || JSON.stringify(error.error);
                        }
                    } else if (Array.isArray(error) && error.length > 0) {
                        detail = error[0];
                    } else if (error && typeof error === 'object') {
                        detail = error.Message || error.message || JSON.stringify(error);
                    } else {
                        detail = error;
                    }
                    if (!detail && error && error.status) {
                        detail = `Error ${error.status}: ${error.statusText || error.message}`;
                    }
                    this.messageService.add({ severity: 'error', summary: 'Error', detail });
                    this.loading = false;
                }
            );
    }
    // Removed loginWithPassCode as passCode is no longer used
    onForgetEmail() {

        this.forgetEmailPopup = true;
    }
    closeMobilePop() {
        this.loginForm.reset();
    }

}
