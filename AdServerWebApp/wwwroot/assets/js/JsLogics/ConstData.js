function getAPIConnection() {
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
        return "https://localhost:7168/";
    } else if (window.location.hostname == "trukaststreams.augursapps.com") {
        return "https://trukaststreams.augursapps.com/"
    }
    else if (window.location.hostname == "pro.streamkast.co") {
        return `https://pro.streamkast.co/`;
    }
    else {
        return "https://trukaststreams.augursapps.com/"
    }
}

function getLogoutLocation() {
    var location = "account/login"
    var loginFromConst = localStorage.getItem('LoginFrom');
    if (loginFromConst == "Admin") {
        location = "admin/login"
    }
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
        return `https://localhost:7168/${location}`;
    } else if (window.location.hostname == "trukaststreams.augursapps.com") {
        return `https://trukaststreams.augursapps.com/${location}`;
    } else if (window.location.hostname == "pro.streamkast.co") {
        return `https://pro.streamkast.co/${location}`;
    }
}

function getVastAPIConnection() {
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
        return "http://localhost:5257/";
    } else if (window.location.hostname == "trukaststreams.augursapps.com") {
        return "https://trukastvast.augursapps.com/"
    } else {
        return "https://trukastvast.augursapps.com/"
    }
}
function getMobileAPIConnection() {
    if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
        //return "https://trukastapps.augursapps.com/"
        return "https://api.trucastserver.com/";
       // return "https://localhost:7022/";
    } else if (window.location.hostname == "trukaststreams.augursapps.com") {
        return "https://trukastapps.augursapps.com/"
    } else if (window.location.hostname == "pro.streamkast.co") {
        return "https://api.trucastserver.com/"
    } else {
        return "https://trukastapps.augursapps.com/"
    }
}