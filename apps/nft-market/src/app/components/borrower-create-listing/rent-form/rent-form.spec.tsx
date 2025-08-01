import { render } from "@testing-library/react";

import RentForm from "./rent-form";

describe("InputItem", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<RentForm />);
    expect(baseElement).toBeTruthy();
  });
});
