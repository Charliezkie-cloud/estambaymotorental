import { describe, expect, it } from "vitest";
import { getBookingsOverlappingDay } from "@/lib/helpers/booking-availability-helpers";
import type { BookingRow } from "@/types/models.types";

function createBooking(overrides: Partial<BookingRow>): BookingRow {
  return {
    id: 1,
    created_at: "2026-08-01T00:00:00.000Z",
    vehicle_id: 7,
    number_of_days_rent: 1,
    rental_date: "2026-08-10",
    time_of_rental: "09:00:00",
    return_date: "2026-08-10",
    time_of_return: "17:00:00",
    full_name: "Juan Dela Cruz",
    phone_number: "09171234567",
    facebook_account: "juan.delacruz",
    drivers_license_image: "license.jpg",
    valid_id_image: "valid-id.jpg",
    payment_receipt_image: "receipt.jpg",
    payment_method_id: 1,
    is_delivery: 0,
    address_for_delivery: "",
    delivery_fee: 0,
    pickup_fee: 0,
    amount: 1000,
    booking_status: 3,
    payment_status: 3,
    ...overrides,
  };
}

// Mirrors how parseBookingDateTime reads a date string so the tests do not
// depend on the timezone of the machine running them.
function localDayFromDateString(date: string): Date {
  const parsed = new Date(date);
  return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

describe("getBookingsOverlappingDay", () => {
  it("returns every booking that shares the same rental and return schedule", () => {
    const bookings = [
      createBooking({ id: 1 }),
      createBooking({ id: 2 }),
    ];

    const result = getBookingsOverlappingDay(bookings, localDayFromDateString("2026-08-10"));

    expect(result.map((booking) => booking.id)).toEqual([1, 2]);
  });

  it("matches bookings that span multiple days and orders them by start time", () => {
    const bookings = [
      createBooking({
        id: 3,
        rental_date: "2026-08-10",
        time_of_rental: "14:00:00",
        return_date: "2026-08-11",
        time_of_return: "10:00:00",
      }),
      createBooking({
        id: 1,
        rental_date: "2026-08-10",
        time_of_rental: "09:00:00",
        return_date: "2026-08-12",
        time_of_return: "09:00:00",
      }),
      createBooking({
        id: 2,
        rental_date: "2026-08-10",
        time_of_rental: "09:00:00",
        return_date: "2026-08-12",
        time_of_return: "09:00:00",
      }),
    ];

    const result = getBookingsOverlappingDay(bookings, localDayFromDateString("2026-08-10"));

    expect(result.map((booking) => booking.id)).toEqual([1, 2, 3]);

    const returnDayResult = getBookingsOverlappingDay(
      bookings,
      localDayFromDateString("2026-08-12")
    );
    expect(returnDayResult.map((booking) => booking.id)).toEqual([1, 2]);
  });

  it("does not match bookings that end at or start at the day boundary", () => {
    const bookings = [
      createBooking({
        id: 1,
        rental_date: "2026-08-09",
        time_of_rental: "10:00:00",
        return_date: "2026-08-10",
        time_of_return: "00:00:00",
      }),
      createBooking({
        id: 2,
        rental_date: "2026-08-11",
        time_of_rental: "00:00:00",
        return_date: "2026-08-11",
        time_of_return: "10:00:00",
      }),
      createBooking({
        id: 3,
        rental_date: "2026-08-10",
        time_of_rental: "23:59:00",
        return_date: "2026-08-11",
        time_of_return: "01:00:00",
      }),
    ];

    const result = getBookingsOverlappingDay(bookings, localDayFromDateString("2026-08-10"));

    expect(result.map((booking) => booking.id)).toEqual([3]);
  });

  it("includes bookings regardless of booking status", () => {
    const bookings = [
      createBooking({ id: 1, booking_status: 5 }),
      createBooking({ id: 2, booking_status: 1 }),
    ];

    const result = getBookingsOverlappingDay(bookings, localDayFromDateString("2026-08-10"));

    expect(result.map((booking) => booking.id)).toEqual([1, 2]);
  });
});
