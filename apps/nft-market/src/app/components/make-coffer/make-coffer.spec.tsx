import { render } from "@testing-library/react";

import MakeCOffer from "./make-coffer";

describe("MakeCOffer", () => {
  it("should render successfully", () => {
    const { baseElement } = render(<MakeCOffer />);
    expect(baseElement).toBeTruthy();
  });
});
