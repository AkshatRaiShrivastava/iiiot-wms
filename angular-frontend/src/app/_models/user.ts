export class User {
    id!: number;
    username!: string;
    firstName?: string;
    lastName?: string;
    isSimulated?: boolean;
    token?: string;
    locationId: number = 0;
    locationName?: string;
    profilePhoto?: string;
}