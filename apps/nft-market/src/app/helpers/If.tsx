export interface IfProps {
  condition: boolean;
  children: JSX.Element | null;
}

export default function If({ condition, children }: IfProps): JSX.Element | null {
  return condition ? children : null;
}
