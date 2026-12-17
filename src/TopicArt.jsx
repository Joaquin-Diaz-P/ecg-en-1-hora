// Miniaturas decorativas del índice.
export default function TopicArt({ index }) {
  const pictures = [
    <g transform="translate(64 36) rotate(-12)" key="guide">
      <rect x="-32" y="-25" width="68" height="53" rx="5" fill="#f6c7d2" stroke="none" />
      <rect x="-36" y="-29" width="68" height="53" rx="5" fill="white" strokeWidth="1.5" />
      <path d="M-27 -18h16m-16 32h28m6 0h6" stroke="#e4a5b6" />
      <path d="M-28 -1h8l4 -4 5 8 6 -17 6 21 5 -8h17" />
    </g>,
    <g key="rate">
      <rect x="34" y="14" width="62" height="45" fill="#fae0e6" stroke="none" />
      <path
        d="M34 57V12m62 0v45M34 13h62m-57 -4 -5 4 5 4m52 -8 5 4 -5 4"
        strokeWidth="1.4"
        stroke="#d96083"
      />
      <path d="M8 46h6q5 -9 10 0h5l2 3 3 -25 4 30 3 -8h4q8 -14 16 0h15q5 -9 10 0h4l3 3 3 -25 4 30 3 -8h4q8 -14 16 0" />
    </g>,
    <g key="wave">
      <path fill="#f9c9d5" stroke="none" d="M47 47l5 4 6 -41 7 51 5 -14Z" />
      <path d="M8 47h9q8 -17 16 0h14l5 4 6 -41 7 51 5 -14h11q12 -25 25 0h16" />
      <g fill="currentColor" stroke="none">
        {[
          [25, 38],
          [58, 10],
          [94, 34],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r="3" />
        ))}
      </g>
    </g>,
    <g key="ischemia" transform="translate(27 2) scale(.81)" strokeWidth="2.4">
      <path
        d="M41 70C22 61 9 53 12 32Q14 20 26 18L23 6 32 4 35 17Q37 5 56 4L58 12Q48 13 48 22Q65 9 77 14L76 23Q63 21 60 30Q81 39 75 70Q69 82 41 70Z"
        fill="#fce4e9"
      />
      <path
        d="M17 44Q27 33 43 32Q45 26 53 24M43 32Q57 42 53 50T67 73M53 49Q59 46 69 49M48 38Q39 49 31 51M38 46Q40 54 45 58M27 18Q32 21 31 30M49 14Q67 12 64 7"
        stroke="#ce4267"
      />
    </g>,
    <g key="rhythm">
      <path d="M4 42l5 2 3 -2 3 6 4 -31 4 34 4 -8q5 -13 12 0l4 2 3 -5 4 7 4 -29 5 33 3 -9q7 -13 12 0l4 2 3 -4 3 5 4 -4 3 2 3 -2 3 5 4 -30 4 35 3 -9q5 -13 12 0h6" />
    </g>,
  ]
  return (
    <svg
      className="topic-art"
      viewBox="0 0 130 72"
      aria-hidden="true"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeLinecap="round"
      strokeWidth="2.1"
      fill="none"
    >
      {pictures[index]}
    </svg>
  )
}
