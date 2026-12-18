import { Calendar } from "@/components/ui/calendar";
import React, { useEffect, useState } from "react";
import { DateRange } from "react-day-picker";
import { toast } from "sonner";
import { getAllBookings } from "@/lib/supabase/tables/bookings-table";
import { getBookingsOverlappingDay } from "@/lib/helpers/booking-availability-helpers";
import { BookingRow } from "@/types/models.types";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Lightbox from "yet-another-react-lightbox";
import Image from "next/image";
import { CalendarDaysIcon, CarIcon, ExternalLinkIcon, ReceiptIcon, TruckIcon, UserIcon, FileTextIcon, InfoIcon, type LucideIcon } from "lucide-react";

// Types
type BookingCalendar = {
  from: Date;
  to: Date;
  details: BookingRow;
};

type StatusBadge = {
  label: string;
  variant: React.ComponentProps<typeof Badge>["variant"];
};

// Constants
const PAYMENT_STATUS_BADGES: Record<number, StatusBadge> = {
  1: { label: "Paid", variant: "default" },
  2: { label: "Partially Paid", variant: "secondary" },
  3: { label: "Pending", variant: "outline" }
};

const BOOKING_STATUS_BADGES: Record<number, StatusBadge> = {
  1: { label: "Completed", variant: "default" },
  2: { label: "Change Unit", variant: "outline" },
  3: { label: "Reserved", variant: "secondary" },
  4: { label: "Rescheduled", variant: "outline" },
  5: { label: "Cancelled", variant: "destructive" },
  6: { label: "On-Going", variant: "secondary" }
};

// Components
function Section({ icon: Icon, title, children }: {
  icon: LucideIcon;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 border-b border-border pb-2">
        <Icon className="size-4 text-muted-foreground" />
        <h5 className="text-sm font-semibold uppercase tracking-widest text-muted-foreground">{title}</h5>
      </div>

      <div className="grid sm:grid-cols-2 gap-x-6 gap-y-5">
        {children}
      </div>
    </section>
  );
}

function Field({ label, className, children }: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={`space-y-1.5 min-w-0 ${className ?? ""}`}>
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <div className="text-sm font-medium">{children}</div>
    </div>
  );
}

function DocumentPreview({ label, src, alt, onPreview }: {
  label: string;
  src?: string | null;
  alt: string;
  onPreview: (src: string) => void;
}) {
  return (
    <Field label={label}>
      {src ? (
        <button
          type="button"
          onClick={() => onPreview(src)}
          aria-label={`Preview ${label}`}
          className="group relative block w-full aspect-video rounded-xl overflow-hidden border border-border bg-muted cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Image
            src={src}
            alt={alt}
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
            fill
            unoptimized
          />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 group-focus-visible:bg-black/30 transition-colors duration-200 flex items-center justify-center">
            <ExternalLinkIcon className="text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-200 h-8 w-8 drop-shadow-lg" />
          </div>
        </button>
      ) : (
        <div className="flex w-full aspect-video items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 text-xs font-normal text-muted-foreground">
          No image uploaded
        </div>
      )}
    </Field>
  );
}

export default function AdminDashboardBookingCalendar() {
  // States
  const [range, setRange] = useState<DateRange | undefined>(undefined);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [bookingsCalendar, setBookingCalendar] = useState<BookingCalendar[]>([]);
  const [selectedDayBookings, setSelectedDayBookings] = useState<BookingRow[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<number | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>(undefined);

  const selectedBooking = selectedDayBookings.find(
    (booking) => booking.id === selectedBookingId
  );

  // Events
  function handleSelectDayClick(day: Date): void {
    const dayBookings = getBookingsOverlappingDay(bookings, day);

    setSelectedDayBookings(dayBookings);
    setSelectedBookingId(dayBookings[0]?.id ?? null);
  }

  // Helpers
  function formatDate(date: string): string {
    const parsed = new Date(date);

    return parsed.toLocaleString("en-PH", { dateStyle: "long" });
  }

  function formatTime(timeStr: string): string {
    const [hourStr, minuteStr] = timeStr.split(":");
    let hour = parseInt(hourStr, 10);
    const period = hour >= 12 ? "PM" : "AM";
    hour = hour % 12 || 12;
    return minuteStr === "00" ? `${hour} ${period}` : `${hour}:${minuteStr} ${period}`;
  }

  function formatCurrency(amount: number): string {
    return amount.toLocaleString("en-PH", {
      style: "currency",
      currency: "PHP"
    });
  }

  function renderStatusBadge(map: Record<number, StatusBadge>, status: number): React.ReactElement {
    const badge = map[status];

    if (!badge)
      return <span className="text-sm text-muted-foreground">—</span>;

    return <Badge variant={badge.variant}>{badge.label}</Badge>;
  }

  // useEffects
  useEffect(() => {
    async function main() {
      try {
        const response = await getAllBookings();

        if (response)
          setBookings(response);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Something went wrong while fetching the bookings.");
      }
    }

    main().then().catch();
  }, []);

  useEffect(() => {
    if (bookings.length < 1)
      return;

    function main() {
      setBookingCalendar(bookings.map(e => {
        return {
          from: new Date(e.rental_date),
          to: new Date(e.return_date),
          details: e
        };
      }));
    }

    main();
  }, [bookings]);

  return (
    <>
      {imagePreview && (
        <Lightbox
          open={!!imagePreview}
          close={() => setImagePreview(undefined)}
          slides={[{ src: imagePreview }]}
        />
      )}

      <div className="flex flex-col md:flex-row gap-4">
        <Card className="w-full md:w-fit shrink-0">
          <CardContent className="px-2 md:px-6 space-y-4">
            <Calendar
              mode="range"
              selected={range}
              onSelect={setRange}
              modifiers={{ booked: bookingsCalendar }}
              modifiersClassNames={{
                booked: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400 line-through"
              }}
              className="p-0 bg-transparent [--cell-size:3rem] md:[--cell-size:6rem]"
              onDayClick={handleSelectDayClick}
            />

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-sm border border-red-200 bg-red-100 dark:border-red-900 dark:bg-red-950" />
                Booked
              </span>
              <span className="flex items-center gap-2">
                <span className="size-3 rounded-sm bg-primary" />
                Selected
              </span>
            </div>
          </CardContent>
        </Card>

        <div className="relative w-full h-187.5 md:h-auto">
          <div className="flex h-full min-h-0 flex-col gap-4 md:absolute md:inset-0">
            {selectedDayBookings.length > 1 && (
              <Card className="shrink-0">
                <CardHeader>
                  <CardTitle className="uppercase tracking-wider">Bookings on this date</CardTitle>
                  <p className="text-sm text-muted-foreground">
                    {selectedDayBookings.length} bookings overlap this date. Select one to view its details.
                  </p>
                </CardHeader>
                <CardContent>
                  <ul className="max-h-56 space-y-2 overflow-y-auto pr-1">
                    {selectedDayBookings.map((booking) => {
                      const isSelected = booking.id === selectedBookingId;

                      return (
                        <li key={booking.id}>
                          <button
                            type="button"
                            onClick={() => setSelectedBookingId(booking.id)}
                            aria-pressed={isSelected}
                            className={cn(
                              "w-full space-y-1 rounded-lg border px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                              isSelected
                                ? "border-primary bg-muted"
                                : "border-border hover:bg-muted/50"
                            )}
                          >
                            <span className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-medium">{booking.full_name}</span>
                              {renderStatusBadge(BOOKING_STATUS_BADGES, booking.booking_status)}
                            </span>
                            <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                              <span>#{booking.id}</span>
                              <span>{booking.vehicles?.model ?? "—"}</span>
                            </span>
                            <span className="block text-xs text-muted-foreground">
                              {formatDate(booking.rental_date)} at {formatTime(booking.time_of_rental)}
                              {" – "}
                              {formatDate(booking.return_date)} at {formatTime(booking.time_of_return)}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </CardContent>
              </Card>
            )}

            <div className="relative min-h-0 flex-1">
              {!selectedBooking && (
                <Card className="h-full md:absolute md:inset-0">
                  <CardHeader>
                    <CardTitle className="uppercase tracking-wider">Booking Details</CardTitle>
                  </CardHeader>

                  <CardContent className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                    <div className="rounded-full bg-muted p-4">
                      <CalendarDaysIcon className="size-8 text-muted-foreground" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-medium">Select a booking first</p>
                      <p className="text-sm text-muted-foreground">
                        Click a booked date on the calendar to see its details here.
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}
              {selectedBooking && (
                <Card className="h-full md:absolute md:inset-0 overflow-x-hidden overflow-y-auto">
                  <CardHeader>
                    <CardTitle className="uppercase tracking-wider wrap-break-word">{selectedBooking.full_name} Booking Details</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      {formatDate(selectedBooking.rental_date)} – {formatDate(selectedBooking.return_date)}
                    </p>
                  </CardHeader>

                  <CardContent className="space-y-8">
                    <Section icon={InfoIcon} title="Booking Info">
                      <Field label="Booking id">#{selectedBooking.id}</Field>
                      <Field label="Booked At">{formatDate(selectedBooking.created_at)}</Field>

                      <Field label="Payment Status">
                        {renderStatusBadge(PAYMENT_STATUS_BADGES, selectedBooking.payment_status)}
                      </Field>
                      <Field label="Booking Status">
                        {renderStatusBadge(BOOKING_STATUS_BADGES, selectedBooking.booking_status)}
                      </Field>
                    </Section>

                    <Section icon={CarIcon} title="Rental Details">
                      <Field label="Vehicle">
                      <span className="flex items-center gap-1">
                        {selectedBooking.vehicles?.model}{" "}
                        <span className="text-muted-foreground font-normal">({selectedBooking.vehicles?.vehicle_colors?.name})</span>
                      </span>
                      </Field>
                      <Field label="Number of Days">{selectedBooking.number_of_days_rent}</Field>

                      <Field label="Rental Date">{formatDate(selectedBooking.rental_date)}</Field>
                      <Field label="Rental Time">{formatTime(selectedBooking.time_of_rental)}</Field>

                      <Field label="Return Date">{formatDate(selectedBooking.return_date)}</Field>
                      <Field label="Return Time">{formatTime(selectedBooking.time_of_return)}</Field>
                    </Section>

                    <Section icon={UserIcon} title="Customer Details">
                      <Field label="Full Name">{selectedBooking.full_name}</Field>
                      <Field label="Phone Number">{selectedBooking.phone_number}</Field>

                      <Field label="Facebook Account" className="wrap-break-word">{selectedBooking.facebook_account}</Field>
                      <Field label="Payment Method">{selectedBooking.payment_methods?.name ?? ""}</Field>
                    </Section>

                    <Section icon={FileTextIcon} title="Documents">
                      <DocumentPreview
                        label="Driver's License"
                        src={selectedBooking.drivers_license_image_url}
                        alt={`${selectedBooking.full_name}'s driver's license`}
                        onPreview={setImagePreview}
                      />
                      <DocumentPreview
                        label="Valid ID"
                        src={selectedBooking.valid_id_image_url}
                        alt={`${selectedBooking.full_name}'s valid id`}
                        onPreview={setImagePreview}
                      />
                      <DocumentPreview
                        label="Payment Receipt"
                        src={selectedBooking.receipt_image_url}
                        alt={`${selectedBooking.full_name}'s payment receipt`}
                        onPreview={setImagePreview}
                      />
                    </Section>

                    <Section icon={TruckIcon} title="Delivery Details">
                      <Field label="Is Delivery?">
                        <Badge variant={selectedBooking.is_delivery === 1 ? "default" : "outline"}>
                          {selectedBooking.is_delivery === 1 ? "Yes" : "No"}
                        </Badge>
                      </Field>

                      {selectedBooking.is_delivery === 1 && (
                        <Card className="bg-muted/40 shadow-none sm:col-span-2">
                          <CardContent className="grid sm:grid-cols-2 gap-x-6 gap-y-5">
                            <Field label="Delivery Address" className="wrap-break-word">{selectedBooking.address_for_delivery}</Field>
                            <Field label="Delivery Fee">{formatCurrency(selectedBooking.delivery_fee)}</Field>

                            <Field label="Pickup Fee">{formatCurrency(selectedBooking.pickup_fee)}</Field>
                          </CardContent>
                        </Card>
                      )}
                    </Section>

                    <Section icon={ReceiptIcon} title="Amount">
                      <Card className="bg-muted/40 shadow-none sm:col-span-2">
                        <CardContent className="space-y-1">
                          <p className="text-xs uppercase tracking-wide text-muted-foreground">Total Amount</p>
                          <p className="text-2xl font-semibold tabular-nums">{formatCurrency(selectedBooking.amount)}</p>
                          <p className="text-xs text-muted-foreground">
                            Based on {selectedBooking.number_of_days_rent ?? "—"} day(s) of rental
                            {selectedBooking.is_delivery === 1 ? " plus delivery fees" : ""}.
                          </p>
                        </CardContent>
                      </Card>
                    </Section>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
