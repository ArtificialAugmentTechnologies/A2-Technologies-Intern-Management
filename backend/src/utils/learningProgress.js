// How much of a learning task counts as done, in percent. Only verified work is
// 100%. Work waiting for review counts as 90%, anything else by the progress
// the intern has set.
const getLearningProgress = ({ status, progress }) => {
  if (status === "Verified") return 100;
  if (status === "Submitted") return 90;
  return Math.min(progress, 95);
};

module.exports = { getLearningProgress };
