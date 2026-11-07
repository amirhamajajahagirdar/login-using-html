
let users = [];

// Registration function
function register() {

    let name = document.getElementById("regname").value.trim();
    let email = document.getElementById("regemail").value.trim();
    let password = document.getElementById("regpassword").value;

    // Check empty fields
    if (name === "" || email === "" || password === "") {
        alert("Please fill in all fields");
        return;
    }

    // Check duplicate email
    let existingUser = users.find(function(user) {
        return user.email.toLowerCase() === email.toLowerCase();
    });

    if (existingUser) {
        alert("Email is already registered!");
        return;
    }

    // Create new user
    let user = {
        name: name,
        email: email,
        password: password
    };

    // Add user to array
    users.push(user);

    // Save users to CSV
    saveCSV();

    alert("Registration successful!");

    // Clear registration fields
    document.getElementById("regname").value = "";
    document.getElementById("regemail").value = "";
    document.getElementById("regpassword").value = "";
}


// Save users as CSV file
function saveCSV() {

    let csv = "Name,Email,Password";

    users.forEach(function(user) {

        csv += user.name + "," +
               user.email + "," +
               user.password + "";

    });

    let blob = new Blob([csv], {
        type: "text/csv"
    });

    let link = document.createElement("a");

    link.href = URL.createObjectURL(blob);
    link.download = "users.csv";

    link.click();

    URL.revokeObjectURL(link.href);
}


// Login function
function login() {

    let email = document.getElementById("loginemail").value.trim();
    let password = document.getElementById("loginpassword").value;

    if (email === "" || password === "") {
        alert("Please enter email and password");
        return;
    }

    // Find registered user
    let found = users.find(function(user) {

        return user.email.toLowerCase() === email.toLowerCase() &&
               user.password === password;

    });

    if (found) {

        alert("Login successful! Welcome " + found.name);

        document.getElementById("loginemail").value = "";
        document.getElementById("loginpassword").value = "";

    } else {

        alert("Invalid email or password");

    }
}