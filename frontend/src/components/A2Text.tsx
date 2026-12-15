// The company name is "A squared": every "A2" in the text is shown as an A with
// a small raised orange 2.
const A2Text = ({ text }: { text: string }) => (
  <span>
    {text.split(/\bA2\b/).map((part, index) => (
      <span key={index}>
        {index > 0 && (
          <>
            A<sup className="text-[#FF5F2E]">2</sup>
          </>
        )}
        {part}
      </span>
    ))}
  </span>
);

export default A2Text;
