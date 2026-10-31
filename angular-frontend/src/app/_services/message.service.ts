import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class MessageService {

  public _message = new BehaviorSubject<any>([]);

  constructor() { }
  
  emit<T>(data: T) {
    this._message.next(data);
  }
  on<T>(): Observable<T> {
    return this._message.asObservable();
  }

}
