import { Injectable } from '@angular/core';
import * as CryptoJS from 'crypto-js';
import { ApiconstantService } from '../_constant/apiconstant.service';

@Injectable({
  providedIn: 'root'
})

export class EncrDecrService {
  constructor(private apiconstantService:ApiconstantService) { }
  
  //The set method is use for encrypt the value.
  set(value){
    var key = CryptoJS.enc.Utf8.parse(this.apiconstantService.encodeKey);
    var iv = CryptoJS.enc.Utf8.parse(this.apiconstantService.encodeKey);
    var encrypted = CryptoJS.AES.encrypt(CryptoJS.enc.Utf8.parse(value.toString()), key,
    {
        keySize: 128 / 8,
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });

    return encrypted.toString();
  }

  //The get method is use for decrypt the value.
  get(value){
    var key = CryptoJS.enc.Utf8.parse(this.apiconstantService.encodeKey);
    var iv = CryptoJS.enc.Utf8.parse(this.apiconstantService.encodeKey);
    var decrypted = CryptoJS.AES.decrypt(value, key, {
        keySize: 128 / 8,
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7
    });

    return decrypted.toString(CryptoJS.enc.Utf8);
  }
}