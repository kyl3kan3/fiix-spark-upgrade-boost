import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import PilotWaitlist from "@/components/marketing/PilotWaitlist";
import { submitPilotLead } from "@/services/marketingLeadService";

vi.mock("@/services/marketingLeadService", () => ({ submitPilotLead: vi.fn() }));
const submit = vi.mocked(submitPilotLead);

function renderForm() {
  render(<MemoryRouter><PilotWaitlist /></MemoryRouter>);
  return screen.getByRole("button", { name: "Join the waitlist" });
}

function fillForm() {
  fireEvent.change(screen.getByLabelText("Name"), { target: { value: "  Pilot Test  " } });
  fireEvent.change(screen.getByLabelText("Work email"), { target: { value: "pilot@example.test" } });
}

afterEach(() => {
  cleanup();
  submit.mockReset();
});

describe("homepage pilot waitlist", () => {
  it("does not send empty or invalid fields", () => {
    const button = renderForm();
    fireEvent.change(screen.getByLabelText("Work email"), { target: { value: "not-an-email" } });
    fireEvent.click(button);
    expect(screen.getByText("Enter your name.")).toBeTruthy();
    expect(screen.getByText("Enter a valid work email.")).toBeTruthy();
    expect(submit).not.toHaveBeenCalled();
  });

  it("sends the opt-in and confirms only after an accepted write", async () => {
    submit.mockResolvedValueOnce(undefined);
    const button = renderForm();
    fillForm();
    fireEvent.click(button);
    expect(await screen.findByRole("status")).toHaveTextContent("You’re on the waitlist.");
    expect(submit).toHaveBeenCalledWith({ name: "Pilot Test", email: "pilot@example.test", company: "", sourceUrl: expect.stringMatching(/#pilot-waitlist$/) });
  });

  it("retains inputs and allows a retry after a failed write", async () => {
    submit.mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(undefined);
    const button = renderForm();
    fillForm();
    fireEvent.click(button);
    expect(await screen.findByRole("alert")).toHaveTextContent("Please try again.");
    expect(screen.getByLabelText("Work email")).toHaveValue("pilot@example.test");
    await waitFor(() => expect(button).not.toBeDisabled());
    fireEvent.click(button);
    expect(await screen.findByRole("status")).toHaveTextContent("You’re on the waitlist.");
  });
});
