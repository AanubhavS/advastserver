const mediaPlayerInit = (isAutoPlay) => {
    const audio = $("#audio")[0]; // Get the audio element
    const playPauseBtn = $(".playPauseBtn");
    const playPauseBtnHeader = $(".playPauseBtnHeader");
    const seekBar = $("#seekBar");
    const currentTimeDisplay = $("#currentTime");
    const totalTimeDisplay = $("#totalTime");
    const muteBtn = $(".mute_btn");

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

    function updateVolumeBars() {
        const volumeLevel = Math.round(audio.volume * 5); // Scale 0-5
        
        document.querySelectorAll(".volume-bars").forEach(volumeContainer => {
            const bars = volumeContainer.querySelectorAll(".bar");

            bars.forEach((bar, index) => {
                if (index < volumeLevel) {
                    bar.classList.add("active");
                } else {
                    bar.classList.remove("active");
                }
            });
        });
    }

    // Add event listener to all bars across the page
    document.querySelectorAll(".volume-bars .bar").forEach((bar, index, bars) => {
        bar.addEventListener("click", () => {
            const volumeLevel = (index % 5 + 1) / 5; // Convert click to volume level
            audio.volume = volumeLevel;
            audio.muted = false;

            if (audio.volume === 0) {
                audio.muted = !audio.muted;
                muteBtn.find("i").removeClass("bi-volume-up-fill").addClass("bi-volume-mute-fill");
            } else {
                audio.muted = false;
                muteBtn.find("i").removeClass("bi-volume-mute-fill").addClass("bi-volume-up-fill");
            }

            updateVolumeBars();
        });
    });

    // Mute functionality
    muteBtn.on("click", function () {
        audio.muted = !audio.muted;
        // Toggle mute/unmute icon
        muteBtn.find("i").toggleClass("bi-volume-up-fill bi-volume-mute-fill");

        updateVolumeBars();
    });

    updateSeekbarBackground();
    updateVolumeBars();

    playPauseBtn.on("click", togglePlayPause);

    if (isAutoPlay && audio) {
        togglePlayPause();
    }
};

