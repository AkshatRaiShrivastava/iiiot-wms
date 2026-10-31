import { Injectable } from "@angular/core";
import { Router } from "@angular/router";
import { BehaviorSubject, Observable } from "rxjs";
import { map } from "rxjs/operators";
import { User } from "../_models/user";
import { DataserviceService } from "../_services/dataservice.service";

@Injectable({ providedIn: "root" })
export class AuthenticationService {
  private currentUserSubject: BehaviorSubject<User | null>;
  public currentUser: Observable<User | null>;

  constructor(private dataservice: DataserviceService,

    private router: Router) {
    const storedUser = localStorage.getItem("currentUser");
    this.currentUserSubject = new BehaviorSubject<User | null>(
      storedUser ? JSON.parse(storedUser) : null
    );
    this.currentUser = this.currentUserSubject.asObservable();
  }
  public get currentUserValue(): User | null {
    return this.currentUserSubject.value;
  }
  login(command: any) {
    return this.dataservice.login(command).pipe(
      map((user) => {
        localStorage.setItem("currentUser", JSON.stringify(user));
        if (user.profilePhoto > 0) {
          this.loadProfileImage(user.profilePhoto)

        }
        this.currentUserSubject.next(user);
        return user;
      })
    );
  }
  loadProfileImage(fileId) {
    this.dataservice.getProfileImage(fileId).subscribe(
      resp => {
        localStorage.setItem("profilePhoto", JSON.stringify(resp));


      });



  }

  Registration(command) {
    return this.dataservice.RegisterUser(command);
  }

  logout() {
    localStorage.removeItem("currentUser");

    this.currentUserSubject.next(null);
    this.router.navigate(["/auth/login"]);

  }



  changePassword(command) {
    return this.dataservice.ChangePassword(command);
  }


  // simulateUser(userId: number) {
  //   return this.dataservice.simulateUser(userId).pipe(
  //     map((user) => {
  //       localStorage.clear();
  //       localStorage.setItem("currentUser", JSON.stringify(user));
  //       this.currentUserSubject.next(user);
  //       return user;
  //     })
  //   );
  // }
}
