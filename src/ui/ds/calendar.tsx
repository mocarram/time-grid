"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ComponentProps } from "react";
import { DayPicker } from "react-day-picker";

// react-day-picker 10 on design-system classes (bundle.css, Calendar). Day
// flags and selection states apply to the cell (`day`); the clickable element
// is `day_button`. Imported lazily: it pulls in react-day-picker and date-fns.

export type CalendarProps = ComponentProps<typeof DayPicker>;

export function Calendar({ showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className="tg-calendar"
      classNames={{
        months: "tg-calendar__months",
        month_caption: "tg-calendar__caption",
        nav: "tg-calendar__nav",
        button_previous: "tg-icon-btn tg-icon-btn--sm",
        button_next: "tg-icon-btn tg-icon-btn--sm",
        month_grid: "tg-calendar__grid",
        weekday: "tg-calendar__weekday",
        day: "tg-calendar__day",
        day_button: "tg-calendar__day-btn",
        today: "tg-calendar__day--today",
        selected: "tg-calendar__day--selected",
        outside: "tg-calendar__day--outside",
        disabled: "tg-calendar__day--disabled",
        hidden: "invisible",
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? (
            <ChevronLeft className="tg-icon" aria-hidden="true" />
          ) : (
            <ChevronRight className="tg-icon" aria-hidden="true" />
          ),
      }}
      {...props}
    />
  );
}
