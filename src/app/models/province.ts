import {District} from "./district";

export interface Province {
  name: string;
  code: number;
  districts: District[];
}
