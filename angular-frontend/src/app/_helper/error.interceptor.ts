import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ClientError } from '../_models/ClientError';
import { AuthenticationService } from '../_services/authentication.service';
import { isObject } from './utils';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
    constructor(private authenticationService: AuthenticationService,
    ) { }

    intercept(request: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
        return next.handle(request).pipe(catchError(err => {
            const errors: Array<ClientError> = err.error;
            if (err.status === 401) {
                this.authenticationService.logout();
                location.reload();
            }
            return throwError(this.ErrorGenerator(err));
        })
        );
        // return next.handle(request).pipe(
        //     catchError(err => {

        //   
        //         if (!err || err.status === undefined) {
        //             return throwError(() => err);
        //         }

        //         if (err.status === 401) {
        //             this.authenticationService.logout();
        //             location.reload();
        //         }

        //         return throwError(() => this.ErrorGenerator(err));
        //     })
        // );



    }
    ErrorGenerator(errors) {
        let errorMessage: ClientError = new ClientError();
        errorMessage.StatusCode = "";
        errorMessage.Message = "";

        var modelErrors = errors.error ? errors.error[""] : null;
        if (modelErrors) {
            errorMessage.StatusCode = errors.status;
            var errormsgs = '<ul>';
            modelErrors.forEach(function (item) {
                errorMessage.Message += '<li>' + item + '</li>';
            })
            errormsgs += '</ul>';
        }
        else if (isObject(errors)) {
            var errormsgs = '<ul>';
            const errorValues = errors.error && typeof errors.error === 'object'
                ? Object.values(errors.error)
                : [errors.error ?? errors.message ?? errors.statusText ?? 'An error occurred'];
            for (let value of errorValues) {
                errormsgs += '<li>' + value + '</li>';
            }
            errormsgs += '</ul>';
            errorMessage.Message = errormsgs;
            errorMessage.StatusCode = errors.StatusCode;

        }
        else {
            errorMessage.Message = errors;
            errorMessage.StatusCode = errors.StatusCode;
        }

        return errorMessage;
    }
}