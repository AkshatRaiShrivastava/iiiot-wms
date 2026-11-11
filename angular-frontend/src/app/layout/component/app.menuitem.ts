import { animate, state, style, transition, trigger } from '@angular/animations';
import { CommonModule } from '@angular/common';
import { Component, HostBinding, Input, OnChanges, OnDestroy, OnInit } from '@angular/core';
import { NavigationEnd, Router, RouterModule } from '@angular/router';
import { MenuItem } from 'primeng/api';
import { RippleModule } from 'primeng/ripple';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { LayoutService } from '../service/layout.service';

const EXACT_MATCH_ACTIVE_OPTIONS = {
    paths: 'exact',
    queryParams: 'exact',
    matrixParams: 'ignored',
    fragment: 'ignored'
} as const;

const IGNORED_QUERY_ACTIVE_OPTIONS = {
    paths: 'exact',
    queryParams: 'ignored',
    matrixParams: 'ignored',
    fragment: 'ignored'
} as const;

@Component({
    // eslint-disable-next-line @angular-eslint/component-selector
    selector: '[app-menuitem]',
    standalone: true,
    imports: [CommonModule, RouterModule, RippleModule],
    template: `
        <ng-container>
            <div *ngIf="root && item.visible !== false" class="layout-menuitem-root-text">{{ item.label }}</div>
            <a *ngIf="(!item.routerLink || item.items) && item.visible !== false" [attr.href]="item.url" (click)="itemClick($event)" [ngClass]="item.styleClass" [attr.target]="item.target" tabindex="0" pRipple>
                <i [ngClass]="item.icon" class="layout-menuitem-icon"></i>
                <span class="layout-menuitem-text">{{ item.label }}</span>
                <i class="pi pi-fw pi-angle-down layout-submenu-toggler" *ngIf="item.items"></i>
            </a>
            <a
                *ngIf="item.routerLink && !item.items && item.visible !== false"
                (click)="itemClick($event)"
                [ngClass]="item.styleClass"
                [routerLink]="item.routerLink"
                routerLinkActive="active-route"
                [routerLinkActiveOptions]="itemRouterLinkActiveOptions"
                [fragment]="item.fragment"
                [queryParamsHandling]="item.queryParamsHandling"
                [preserveFragment]="item.preserveFragment"
                [skipLocationChange]="item.skipLocationChange"
                [replaceUrl]="item.replaceUrl"
                [state]="item.state"
                [queryParams]="item.queryParams"
                [attr.target]="item.target"
                tabindex="0"
                pRipple
            >
                <i [ngClass]="item.icon" class="layout-menuitem-icon"></i>
                <span class="layout-menuitem-text">{{ item.label }}</span>
                <i class="pi pi-fw pi-angle-down layout-submenu-toggler" *ngIf="item.items"></i>
            </a>

            <ul *ngIf="item.items && item.visible !== false" [@children]="submenuAnimation">
                <ng-template ngFor let-child let-i="index" [ngForOf]="item.items">
                    <li app-menuitem [item]="child" [index]="i" [parentKey]="key" [class]="child['badgeClass']"></li>
                </ng-template>
            </ul>
        </ng-container>
    `,
    animations: [
        trigger('children', [
            state(
                'collapsed',
                style({
                    height: '0'
                })
            ),
            state(
                'expanded',
                style({
                    height: '*'
                })
            ),
            transition('collapsed <=> expanded', animate('400ms cubic-bezier(0.86, 0, 0.07, 1)'))
        ])
    ]
})
export class AppMenuitem implements OnInit, OnChanges, OnDestroy {
    @Input() item!: MenuItem;

    @Input() index!: number;

    @Input() @HostBinding('class.layout-root-menuitem') root!: boolean;

    @Input() parentKey!: string;

    active = false;

    menuSourceSubscription: Subscription;

    menuResetSubscription: Subscription;

    key: string = '';

    itemRouterLinkActiveOptions: any = IGNORED_QUERY_ACTIVE_OPTIONS;

    constructor(
        public router: Router,
        private layoutService: LayoutService
    ) {
        this.menuSourceSubscription = this.layoutService.menuSource$.subscribe((value) => {
            Promise.resolve(null).then(() => {
                if (value.routeEvent) {
                    this.active = value.key === this.key || value.key.startsWith(this.key + '-') ? true : false;
                } else {
                    if (value.key !== this.key && !value.key.startsWith(this.key + '-')) {
                        this.active = false;
                    }
                }
            });
        });

        this.menuResetSubscription = this.layoutService.resetSource$.subscribe(() => {
            this.active = false;
        });

        this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe((params) => {
            if (this.item.routerLink) {
                this.updateActiveStateFromRoute();
            }
        });
    }

    ngOnInit() {
        this.key = this.parentKey ? this.parentKey + '-' + this.index : String(this.index);
        this.initActiveOptions();

        if (this.item.routerLink) {
            this.updateActiveStateFromRoute();
        }
    }

    ngOnChanges() {
        this.initActiveOptions();
    }

    private initActiveOptions() {
        if (this.item?.routerLinkActiveOptions) {
            this.itemRouterLinkActiveOptions = this.item.routerLinkActiveOptions;
        } else if (this.item?.queryParams && Object.keys(this.item.queryParams).length > 0) {
            this.itemRouterLinkActiveOptions = EXACT_MATCH_ACTIVE_OPTIONS;
        } else {
            this.itemRouterLinkActiveOptions = IGNORED_QUERY_ACTIVE_OPTIONS;
        }
    }

    updateActiveStateFromRoute() {
        if (this.item.items && this.item.items.length > 0) {
            return;
        }

        if (!this.item.routerLink) {
            return;
        }

        const link = Array.isArray(this.item.routerLink) ? this.item.routerLink[0] : this.item.routerLink;
        if (!link) return;

        try {
            const urlTree = this.router.parseUrl(this.router.url);
            const primarySegments = urlTree.root.children['primary']?.segments || [];
            const currentPath = '/' + primarySegments.map((s) => s.path).join('/');
            const targetPath = link.startsWith('/') ? link : '/' + link;

            if (currentPath !== targetPath) {
                return;
            }

            const currentQueryParams = urlTree.queryParams || {};

            // If item specifies queryParams, every parameter must match current URL
            if (this.item.queryParams && Object.keys(this.item.queryParams).length > 0) {
                const matchesAllParams = Object.keys(this.item.queryParams).every(
                    (key) => String(this.item.queryParams![key]) === String(currentQueryParams[key])
                );
                if (!matchesAllParams) {
                    return;
                }
            } else {
                // If item has NO queryParams, do not greedily match when current URL has a tab param
                if (currentQueryParams['tab']) {
                    return;
                }
            }

            this.layoutService.onMenuStateChange({ key: this.key, routeEvent: true });
        } catch {
            let activeRoute = this.router.isActive(link, {
                paths: 'exact',
                queryParams: this.item.queryParams ? 'exact' : 'ignored',
                matrixParams: 'ignored',
                fragment: 'ignored'
            });

            if (activeRoute) {
                this.layoutService.onMenuStateChange({ key: this.key, routeEvent: true });
            }
        }
    }

    itemClick(event: Event) {
        // avoid processing disabled items
        if (this.item.disabled) {
            event.preventDefault();
            return;
        }

        // prevent default hash/page jump on accordion container toggles
        if (this.item.items && this.item.items.length > 0) {
            event.preventDefault();
        }

        // execute command
        if (this.item.command) {
            this.item.command({ originalEvent: event, item: this.item });
        }

        // toggle active state
        if (this.item.items) {
            this.active = !this.active;
        }

        this.layoutService.onMenuStateChange({ key: this.key });
    }

    get submenuAnimation() {
        return this.root ? 'expanded' : this.active ? 'expanded' : 'collapsed';
    }

    @HostBinding('class.active-menuitem')
    get activeClass() {
        return this.active && !this.root;
    }

    ngOnDestroy() {
        if (this.menuSourceSubscription) {
            this.menuSourceSubscription.unsubscribe();
        }

        if (this.menuResetSubscription) {
            this.menuResetSubscription.unsubscribe();
        }
    }
}
