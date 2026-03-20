import { DayPicker, type DayPickerProps } from "react-day-picker";
import "react-day-picker/dist/style.css";

export function Calendar(props: DayPickerProps) {
  return <DayPicker className={`tl-calendar ${props.className ?? ""}`.trim()} {...props} />;
}
