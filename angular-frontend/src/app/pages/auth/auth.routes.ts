import { Routes } from '@angular/router';
import { Access } from './access';
import { Error } from './error';
import { LoginPageComponent } from '../../auth/login-page/login-page.component';
import { PostLoginChooseComponent } from './post-login-choose.component';

export default [
    { path: 'access', component: Access },
    { path: 'error', component: Error },
    { path: 'login', component: LoginPageComponent },
    { path: 'choose', component: PostLoginChooseComponent }
] as Routes;
