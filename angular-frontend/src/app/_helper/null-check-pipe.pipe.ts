import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'nullCheckPipe',
  standalone: true
})
export class NullCheckPipePipe implements PipeTransform {

  transform(value: any, defaultValue: any): any {
  console.log(value);
    //return value !== null && value=="" && value !== undefined ? value : defaultValue;
    return (value !== null && value !== undefined && value !== '') ? value : defaultValue;
  }

}
