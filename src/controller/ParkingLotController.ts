import DefaultParkingStrategy from "../model/DefaultParkingStrategy";
import RandomParkingStrategy from "../model/RandomParkingStrategy";
import ParkingLot from "../model/ParkingLot";
import Vehicle from "../model/Vehicle";
import TicketController from "./TicketController";
import { ISlot, VehicleType } from "../types";

const RATES: Record<VehicleType, number> = {
  [VehicleType.TRUCK]: 30,
  [VehicleType.BIKE]: 10,
  [VehicleType.CAR]: 20,
  [VehicleType.EV_CAR]: 25,
};

export class ParkingLotController {
  parkingLot!: ParkingLot;

  createParkingLot(
    id: string,
    totalFloors: number,
    totalSlots: number,
    strategy: "default" | "random" = "default"
  ) {
    if (this.parkingLot) throw new Error("Parking lot already exists");

    const strategyInstance =
      strategy === "random"
        ? new RandomParkingStrategy()
        : new DefaultParkingStrategy();
    this.parkingLot = new ParkingLot(id, strategyInstance);
    this.parkingLot.addFloors(totalFloors);

    this.parkingLot.floors.forEach((floor) => {
      for (let i = 0; i < totalSlots; i++) {
        let vehicleType: VehicleType = VehicleType.CAR;
        let isReserved = false;

        if (i === 0) vehicleType = VehicleType.TRUCK;
        else if (i === 1) {
          vehicleType = VehicleType.EV_CAR;
          isReserved = true;
        } else if (i <= 3) vehicleType = VehicleType.BIKE;

        floor.addSlot(vehicleType, isReserved);
      }
    });

    return `Created parking lot with ${totalFloors} floors and ${totalSlots} slots per floor`;
  }

  parkVehicle(vType: string, regNo: string, color: string) {
    const vehicleType = VehicleType[vType as keyof typeof VehicleType];
    const vehicle = new Vehicle(vehicleType, regNo, color);
    const ticket = this.parkingLot.parkVehicle(vehicle);
    if (!ticket) return "Parking Lot Full";

    ticket.entryTime = new Date();
    TicketController.tickets.set(ticket.id, ticket);
    return `Parked vehicle. Ticket ID: ${ticket.id}`;
  }

  unparkVehicle(ticketId: string) {
    const ticket = TicketController.getTicketWithId(ticketId);
    if (!ticket) return "Invalid Ticket";

    const exitTime = new Date();
    const duration = Math.ceil(
      (exitTime.getTime() - ticket.entryTime.getTime()) / (1000 * 60 * 60)
    );
    const fee = RATES[ticket.vehicle.type] * duration;

    this.parkingLot.unParkVehicle(ticketId); // clear slot
    TicketController.deleteTicket(ticketId);

    return `Unparked vehicle ${ticket.vehicle.registrationNumber} from slot ${ticketId}. Duration: ${duration} hour(s). Fee: ${fee} units.`;
  }

  display(displayType: string, vType: string) {
    const vehicleType = VehicleType[vType as keyof typeof VehicleType];
    let data;

    switch (displayType) {
      case "free_slots":
      case "free_count":
        data = this.parkingLot.getFreeSlots(
          vehicleType,
          displayType === "free_slots"
        );
        break;
      case "occupied_slots":
        data = this.parkingLot.getOccupiedSlots(vehicleType);
        break;
      default:
        return "Invalid display command";
    }

    let resp = "";
    for (const [floor, slotsOrCount] of Object.entries(data)) {
      resp +=
        printSlotsData(displayType, vehicleType, floor, slotsOrCount) + "\n";
    }
    return resp.trim();
  }
}

function printSlotsData(
  displayType: string,
  vehicleType: string,
  floor: string,
  slotsOrCount?: ISlot[] | number
) {
  switch (displayType) {
    case "free_slots":
      return `Free slots for ${vehicleType} on Floor ${floor}: ${(
        slotsOrCount as ISlot[]
      )
        .map((s) => s.id)
        .join(", ")}`;
    case "free_count":
      return `Free slot count for ${vehicleType} on Floor ${floor}: ${slotsOrCount}`;
    case "occupied_slots":
      return `Occupied slots for ${vehicleType} on Floor ${floor}: ${(
        slotsOrCount as ISlot[]
      )
        .map((s) => s.id)
        .join(", ")}`;
    default:
      return "";
  }
}
