import type { SVGProps } from 'react';

export const Icons = {
  Leaf: (props: SVGProps<SVGSVGElement>) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M11 20A7 7 0 0 1 7 6a7 7 0 0 1 4-4v2a5 5 0 0 0-2 4 5 5 0 0 0 2 4v2a7 7 0 0 1-4-4" />
      <path d="M13 20a7 7 0 0 0 4-14 7 7 0 0 0-4-4v2a5 5 0 0 1 2 4 5 5 0 0 1-2 4v2a7 7 0 0 0 4-4" />
    </svg>
  ),
};
