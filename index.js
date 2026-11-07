let users = [];
function register() {
  let name = document.getElementById("regname").value;
  let email = document.getElementById("regemail").value;
  let password = document.getElementById("regpassword").value;
  if (name == "" || email == "" || password == "") {
    alert("Please fill in all fields");
    return;
  }
  let user = {
    name: name,
    email: email,
    password: password,
  };
  saveCSV();
  users.push(user);
  alert("Registration successful");
  document.getElementById("regname").value = "";
  document.getElementById("regemail").value = "";
  document.getElementById("regpassword").value = "";
}
function saveCSV() {
  let csv = "Name,Email,Password\n";
  csv += user.name + "," + user.email + "," + user.password + "\n";
  let blob = new Blob([csv], { type: "text/csv" });
  let link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "users.csv";
  link.click();
}
function login() {
  let email = document.getElementById("loginemail").value;
  let password = document.getElementById("loginpassword").value;
  let found = users.find(function (user) {
    return user.email === email && user.password === password;
  });
  if (found) {
    alert("Login successful");
  } else {
    alert("Invalid email or password");
  }
}
