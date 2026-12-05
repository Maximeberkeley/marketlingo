const MIN_PASSWORD_LENGTH = 6;
function passwordProblem(password, confirm) {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password !== confirm) return "The two passwords don\u2019t match.";
  return null;
}
export {
  MIN_PASSWORD_LENGTH,
  passwordProblem
};
