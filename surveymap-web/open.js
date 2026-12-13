/* Website copy of SurveyMap only: open straight into the app, without the login screen.
   SurveyMap's login is a client-side gate (it never protected data), and visitors to the website
   shouldn't need the password. Signs in as "Guest" unless someone is already signed in; the
   engineer name can be changed from the user button in the header. The installed app keeps its login. */
(function () {
  try {
    if (!sessionStorage.getItem("smAuth") && !localStorage.getItem("smAuth")) {
      sessionStorage.setItem("smAuth", JSON.stringify({ user: "admin", name: "Guest" }));
    }
  } catch (e) {}
})();
