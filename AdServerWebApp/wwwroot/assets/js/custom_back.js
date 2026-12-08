const mediaPlayerInit = (isAutoPlay) => {
    const audio = $("#audio")[0]; // Get the audio element
    const playPauseBtn = $(".playPauseBtn");
    const playPauseBtnHeader = $(".playPauseBtnHeader");
    const seekBar = $("#seekBar");
    const currentTimeDisplay = $("#currentTime");
    const totalTimeDisplay = $("#totalTime");
    const muteBtn = $(".mute_btn");
    const volumeBar = $("#volumeBar");

    function togglePlayPause() {
        if (audio.paused) {
            audio.play().then(() => {
                playPauseBtn.addClass("playing");
                playPauseBtnHeader.find("i").toggleClass("bi-play-circle-fill bi-pause-circle-fill");
                $(".play-btn").find("i").toggleClass("bi-play-fill bi-pause-fill");
            }).catch(error => {
                console.error("Playback failed:", error);
            });
        } else {
            audio.pause();
            playPauseBtnHeader.find("i").toggleClass("bi-play-circle-fill bi-pause-circle-fill");
            $(".play-btn").find("i").toggleClass("bi-play-fill bi-pause-fill");
            playPauseBtn.removeClass("playing");
        }
    }

    $(audio).on("loadedmetadata", function () {
        seekBar.attr("max", audio.duration);
        totalTimeDisplay.text(formatTime(audio.duration));
    });

    function updateSeekbarBackground() {
        if (!seekBar || !audio) return; // Ensure elements exist
        const progress = (audio.currentTime / audio.duration) * 100; // Convert to percentage
        if (progress >= 0) {
            seekBar[0].style.setProperty('--value', `${progress}%`);
        } else {
            seekBar[0].style.setProperty('--value', `0%`);
        }
    }

    $(audio).on("timeupdate", function () {
        seekBar.val(audio.currentTime);
        currentTimeDisplay.text(formatTime(audio.currentTime));
        updateSeekbarBackground();
    });

    $(audio).on("ended", function () {
        playPauseBtnHeader.find("i").toggleClass("bi-play-circle-fill bi-pause-circle-fill");
        $(".play-btn").find("i").toggleClass("bi-play-fill bi-pause-fill");
        playPauseBtn.removeClass("playing");
    });

    seekBar.on("input", function () {
        audio.currentTime = $(this).val();
        updateSeekbarBackground();
    });

    function formatTime(seconds) {
        const minutes = Math.floor(seconds / 60);
        const secs = Math.floor(seconds % 60);
        return `${minutes}:${secs < 10 ? "0" : ""}${secs}`;
    }

    function updateVolumeBarBackground() {
        if (!volumeBar) return; // Ensure the element exists
        const volume = volumeBar[0].value * 100; // Convert 0-1 range to 0-100
        volumeBar[0].style.setProperty('--value', `${volume}%`);
    }

    updateSeekbarBackground();
    updateVolumeBarBackground();

    // Volume control
    volumeBar.on("input", function () {
        audio.volume = $(this).val();
        if (audio.volume === 0) {
            audio.muted = !audio.muted;
            muteBtn.find("i").removeClass("bi-volume-up-fill").addClass("bi-volume-mute-fill");
        } else {
            audio.muted = false;
            muteBtn.find("i").removeClass("bi-volume-mute-fill").addClass("bi-volume-up-fill");
        }

        updateVolumeBarBackground();
    });

    // Mute functionality
    muteBtn.on("click", function () {
        audio.muted = !audio.muted;

        // Toggle mute/unmute icon
        muteBtn.find("i").toggleClass("bi-volume-up-fill bi-volume-mute-fill");

        // If unmuted, set volume to 100%
        // if (!audio.muted || audio.volume == 0) {
        //     audio.volume = 1;
        //     volumeBar.val(1.0);
        //     console.log(audio.muted, "test volume 1", audio.volume);
        // } else {
        //     console.log(audio.muted, "test volume", audio.volume);
        //     audio.volume = 0;
        //     volumeBar.val(0);
        // }

        // Update volume bar background
        updateVolumeBarBackground();
    });


    playPauseBtn.on("click", togglePlayPause);

    if (isAutoPlay && audio) {
        togglePlayPause();
    }
};


function updateDeviceClass() {
    if ('ontouchstart' in window || navigator.maxTouchPoints > 0) {
        document.body.classList.add('is_touch');
    } else {
        document.body.classList.remove('is_touch');
    }
}

// Run on page load
window.addEventListener('load', updateDeviceClass);

// Run on resize
window.addEventListener('resize', updateDeviceClass);