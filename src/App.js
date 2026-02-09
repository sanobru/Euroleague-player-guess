import React, { useEffect, useState, useCallback } from "react";
import "./index.css";
import axios from 'axios';
import {Header} from './components/Header';
import {Footer} from './components/Footer';
import {Form} from './components/Form';
import {Instructions} from './components/Instructions';
import { Players } from './components/Players';
import Popup from './components/Popup';
import {Silhouette} from './components/Silhouette';
import {Stats} from './components/Stats';

const parseHeightValue = (height) => {
  if (!height) return null;
  if (typeof height === "number") return Math.round(height <= 3 ? height * 100 : height);
  const cleaned = String(height).replace("cm", "").replace(",", ".").trim();
  if (cleaned.includes("'")) {
    const match = cleaned.match(/(\d+)\s*'\s*(\d+)?/);
    if (match) {
      const feet = parseInt(match[1], 10);
      const inches = parseInt(match[2] || "0", 10);
      return Math.round((feet * 12 + inches) * 2.54);
    }
  }
  const numeric = parseFloat(cleaned);
  if (Number.isNaN(numeric)) return null;
  return Math.round(numeric <= 3 ? numeric * 100 : numeric);
}

const getPlayerName = (playerData) => {
  if (playerData.name) return playerData.name;
  const first = playerData.firstName || playerData.firstname || playerData.givenName || "";
  const last = playerData.lastName || playerData.lastname || playerData.surname || playerData.familyName || "";
  return `${first} ${last}`.trim();
}

const getPlayerId = (playerData) => {
  return playerData.playerId || playerData.id || playerData.code || playerData.personId || playerData.uid || playerData.slug || getPlayerName(playerData);
}

const extractPlayers = (data) => {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (Array.isArray(data.players)) return data.players;
  if (Array.isArray(data.data)) return data.data;
  if (Array.isArray(data.results)) return data.results;
  if (Array.isArray(data.response)) return data.response;
  if (data.league && Array.isArray(data.league.standard)) return data.league.standard;
  return [];
}

const getAge = (dateOfBirth) => {
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  const m = today.getMonth() - birthDate.getMonth();
  let age = today.getFullYear() - birthDate.getFullYear();
  if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
  return age;
}

export default function App() {
  const useStickyState = (defaultValue, key) => {
    const [value, setValue] = useState(() => {
      const stickyValue = window.localStorage.getItem(key);
      return stickyValue !== null
        ? JSON.parse(stickyValue)
        : defaultValue;
    });
    useEffect(() => {
      window.localStorage.setItem(key, JSON.stringify(value));
    }, [key, value]);
    return [value, setValue];
  };

  const [counter, setCounter] = useState(1);
  const [cursor, setCursor] = useState(0);
  const [disabled, setDisabled] = useState(false);
  const [finalGuess, setFinalGuess] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [guesses, setGuesses] = useState([]);
  const [instructions, setInstructions] = useState(false);
  const [placeholder, setPlaceholder] = useState("Guess 1 of 8");
  const [player, setPlayer] = useState({ name: "", playerId: "", team: "", teamId: "", nationality: "", pos: "", heightCm: "", heightDisplay: "", age: "", jersey: "", imageUrl: "" })
  const [players, setPlayers] = useState([]);
  const [popupContent, setPopupContent] = useState([]);
  const [popupDisplay, setPopupDisplay] = useState(false);
  const [randomPlayer, setRandomPlayer] = useState({ name: "", playerId: "", team: "", teamId: "", nationality: "", pos: "", heightCm: "", heightDisplay: "", age: "", jersey: "", imageUrl: "" })
  const [silhouette, setSilhouette] = useState(true);
  const [stats, setStats] = useState(true);
  const [statsGames, setStatsGames] = useStickyState(0, "games");
  const [statsGuesses, setStatsGuesses] = useStickyState(0, "guesses");
  const [statsCurrentStreak, setStatsCurrentStreak] = useStickyState(0, "currentstreak");
  const [statsMaxStreak, setStatsMaxStreak] = useStickyState(0, "maxstreak");
  const [statsWins, setStatsWins] = useStickyState(0, "wins");
  const [submit, setSubmit] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const urlPlayers = process.env.REACT_APP_EUROLEAGUE_PLAYERS_URL || process.env.REACT_APP_PLAYERS_URL;
  const playerImageBaseUrl = process.env.REACT_APP_EUROLEAGUE_PLAYER_IMG || process.env.REACT_APP_PLAYER_IMG || "";
  const urlPlayerPic = randomPlayer.imageUrl || `${process.env.PUBLIC_URL}/basketball-solid.svg`;

  const normalizePlayer = useCallback((playerData) => {
    const name = getPlayerName(playerData);
    const playerId = getPlayerId(playerData);
    const nationality = playerData.nationality || playerData.country?.name || playerData.country || playerData.nation || playerData.passport || "";
    const position = playerData.position || playerData.pos || playerData.positionCode || playerData.role || "";
    const heightCm = parseHeightValue(playerData.height || playerData.heightCm || playerData.heightCM || playerData.height_centimeters || playerData.heightInCm);
    const number = playerData.number ?? playerData.jerseyNumber ?? playerData.jersey ?? playerData.shirtNumber ?? "";
    const birthDate = playerData.dateOfBirth || playerData.dateOfBirthUTC || playerData.birthDate || playerData.date_of_birth || playerData.birthday || "";
    const age = playerData.age ?? (birthDate ? getAge(birthDate) : "");
    const teamName = playerData.team?.name || playerData.teamName || playerData.team || playerData.club?.name || playerData.currentTeam?.name || "";
    const teamId = playerData.team?.code || playerData.teamCode || playerData.teamId || playerData.club?.code || playerData.club?.id || "";
    const imageUrl = playerData.imageUrl
      || playerData.image
      || playerData.photoUrl
      || playerData.headshot
      || playerData.photo
      || (playerImageBaseUrl && playerId
        ? (playerImageBaseUrl.includes("{id}")
          ? playerImageBaseUrl.replace("{id}", playerId)
          : `${playerImageBaseUrl}${playerId}`)
        : "");
    const isActive = playerData.isActive ?? playerData.active ?? playerData.is_active;
    return {
      name,
      playerId,
      team: teamName,
      teamId,
      nationality,
      pos: position,
      heightCm,
      heightDisplay: heightCm ? `${heightCm} cm` : "",
      age,
      jersey: number,
      imageUrl,
      isActive
    };
  }, [playerImageBaseUrl]);

  useEffect(() => {
    const initializePlayerPool = async () => {
      if (!urlPlayers) return;
      await axios.get(urlPlayers)
      .then(async resPlayers => {
        const extractedPlayers = extractPlayers(resPlayers.data).map(normalizePlayer);
        const activePlayers = extractedPlayers.filter(playerData => playerData.name && playerData.isActive !== false);
        setPlayers(activePlayers);
      }).catch(err => {
        console.log(err);
      })
    }

    initializePlayerPool();
  }, [urlPlayers, normalizePlayer]);

  useEffect(() => {
    const initializeMysteryPlayer = async () => {
      const playerIds = players.map(p => p.playerId);
      const randomPlayerId = playerIds[Math.floor(Math.random() * playerIds.length)];
      const randomPlayer = players.find(p => p.playerId === randomPlayerId);
      if (!randomPlayer) return;
      setRandomPlayer(randomPlayer);
      console.log('Need a hint? The player plays for', randomPlayer.team);
    }

    if (players.length > 0) initializeMysteryPlayer();
  }, [players]);

  useEffect(() => {
    if (finalGuess) {
      const coloursObject = {
        name: "red", 
        team: "red", 
        nationality: "red", 
        pos: "red", 
        height: "red", 
        age: "red", 
        jersey: "red",
        silhouette: ""
      };
      const randomPlayerStatus = changePlayerStatus(randomPlayer, coloursObject);
      setGuesses((g) => ([ ...g, randomPlayerStatus ]));
    }
  }, [finalGuess, randomPlayer]);

  const changePlaceholder = (selectedPlayer) => {
    return (selectedPlayer.playerId === randomPlayer.playerId) ? 
           "You solved it in " + counter + "!" :
           counter < 8 ? "Guess " + (counter + 1) + " of 8" : "Game Over";
  }

  const changePlayerStatus = (player, coloursObject) => {
    player.nameStatus = coloursObject.name;
    player.teamStatus = coloursObject.team;
    player.nationalityStatus = coloursObject.nationality;
    player.posStatus = coloursObject.pos;
    player.heightStatus = coloursObject.height;
    player.ageStatus = coloursObject.age;
    player.jerseyStatus = coloursObject.jersey;
    player.silhouetteStatus = coloursObject.silhouette;
    return player;
  }

  const checkPlayer = (selectedPlayer) => {
    const statusPlayer = selectedPlayer;
    if (selectedPlayer.playerId === randomPlayer.playerId) {
      setDisabled(true);
      setSilhouette(false);
      setStats(false);
      setGameOver(true);
      statusPlayer.nameStatus = "green";
      setPopupContent(["Match!", randomPlayer.name.toUpperCase(), "You solved it in " + (counter) + (counter === 1 ? " guess" : " guesses")]);
      setPopupDisplay(true);
      updateStats(1);
    }
    if (counter === 8 && selectedPlayer.playerId !== randomPlayer.playerId) {
      setDisabled(true);
      setSilhouette(false);
      setStats(false);
      setGameOver(true);
      statusPlayer.final = true;
      setFinalGuess(true);
      setPopupContent(["Sorry, the correct answer is", randomPlayer.name, "Please try again!"]);
      setPopupDisplay(true);
      updateStats(0);
    }
    const selectedAge = parseInt(selectedPlayer.age, 10);
    const randomAge = parseInt(randomPlayer.age, 10);
    const selectedHeight = selectedPlayer.heightCm;
    const randomHeight = randomPlayer.heightCm;
    const selectedJersey = parseInt(selectedPlayer.jersey, 10);
    const randomJersey = parseInt(randomPlayer.jersey, 10);
    const coloursObject = {
      name: statusPlayer.nameStatus, 
      team: (selectedPlayer.team === randomPlayer.team) ? "green" : "", 
      nationality: (selectedPlayer.nationality === randomPlayer.nationality) ? "green" : "", 
      pos: (selectedPlayer.pos === randomPlayer.pos) ? "green" : checkPositionPartialMatch(selectedPlayer, randomPlayer), 
      height: checkWithinTwo(selectedHeight, randomHeight), 
      age: checkWithinTwo(selectedAge, randomAge), 
      jersey: checkWithinTwo(selectedJersey, randomJersey),
      silhouette: ""
    };
    const selectedPlayerStatus = changePlayerStatus(statusPlayer, coloursObject);
    selectedPlayerStatus.heightDirection = checkDirection(selectedHeight, randomHeight);
    selectedPlayerStatus.ageDirection = checkDirection(selectedAge, randomAge);
    selectedPlayerStatus.jerseyDirection = checkDirection(selectedJersey, randomJersey);
    return selectedPlayerStatus;
  }

  const checkDirection = (selected, random) => {
    if (!Number.isFinite(selected) || !Number.isFinite(random)) return "";
    if (selected > random) return "↓";
    if (selected < random) return "↑";
    return "";
  }

  const checkPositionPartialMatch = (selectedPlayer, randomPlayer) => {
    const selectedPos = (selectedPlayer.pos || "").replace(/[^a-zA-Z]+/g, '');
    const randomPos = (randomPlayer.pos || "").replace(/[^a-zA-Z]+/g, '');
    for (let i = 0; i < randomPos.split("").length; i++) {
      if (selectedPos.includes(randomPos[i])) return "yellow";
    }
  }

  const checkWithinTwo = (selected, random) => {
    if (!Number.isFinite(selected) || !Number.isFinite(random)) return "";
    if (selected === random) return "green";
    if (selected >= random - 2 && selected <= random + 2) return "yellow";
  }

  const enterPlayer = (name, suggestions, i) => {
    const selectedPlayer = { ...suggestions[i], name };
    setPlayer(selectedPlayer);
    const checkedPlayer = checkPlayer(selectedPlayer);
    setGuesses((g) => ([ ...g, checkedPlayer ]));
    setSuggestions([]);
    setCounter(counter + 1);
    setPlayer({ name: "" });
    setPlaceholder(changePlaceholder(selectedPlayer));
  }

  const handleBlur = (e) => {
    e.preventDefault();
    setTimeout(() => {
      setSuggestions([]);
    }, 100);
  }

 const handleChange = (e) => {
    setCursor(0);
    const text = e.target.value;
    const replaceText = text.replace(/([.?*+^$[\]\\(){}|-])/g, '');
    let matches = [];
    if (text.length > 0) {
      matches = players.filter(playerData => {
        const regex = new RegExp(`${replaceText}`, "gi");
        return playerData.name.match(regex);
      });
    }
    setSuggestions(matches.slice(0, 7));
    setPlayer({name: text});
  }

  const handleKeyDown = (e) => {
    if (e.keyCode === 38 && cursor > 0) {
      setCursor(cursor - 1);
    } else if (e.keyCode === 40 && cursor < suggestions.length - 1) {
      setCursor(cursor + 1);
    } else if (e.keyCode === 13) {
      const name = suggestions[cursor] ? suggestions[cursor].name : "";
      if (name.length) {
        setInstructions(false);
        enterPlayer(name, suggestions, cursor);
      }
    }
  }

  const handleMouseDown = (suggestion, i) => {
    enterPlayer(suggestion.name, suggestions, i);
    setSubmit(true);
  }

  const handleMouseOver = (i) => {
    setCursor(i);
  }

  const handleSubmit = (e) => {
    e.preventDefault();
    if (e.target[0].value.length !== 0) setSubmit(true);
  }

  const showInstructions = () => {
    setInstructions(true);
    setSilhouette(false);
    setStats(false);
    setGameOver(false);
    setPopupContent(
      ["Green in any column is a match",
      "Yellow in POS column is a partial match (e.g. G and G-F)",
      "Yellow in HT, AGE, # columns is within 2 (cm, years, numbers)"
    ]);
    setPopupDisplay(true);
  }

  const showSilhouette = () => {
    setSilhouette(true);
    setInstructions(false);
    setStats(false);
    setGameOver(false);
    setPopupContent(["Do you know", "this player?", ""]);
    setPopupDisplay(true);
  }

  const showStats = () => {
    const winPercent = ((statsWins/statsGames) * 100).toFixed(1);
    const averageGuesses = (statsGuesses/statsGames).toFixed(1);
    setStats(true);
    setSilhouette(false);
    setInstructions(false);
    setGameOver(false);
    setPopupContent([statsGames, 
                    statsWins, 
                    (isNaN(parseFloat(winPercent)) ? 0 : winPercent) + "%", 
                    (isNaN(parseFloat(averageGuesses)) ? 0 : averageGuesses),
                    statsCurrentStreak,
                    statsMaxStreak]
                    );
    setPopupDisplay(true);
  }

  const updateStats = (win) => {
    setStatsGames(statsGames + 1);
    setStatsWins(statsWins + win);
    setStatsGuesses(statsGuesses + counter);
    setStatsCurrentStreak(win ? (statsCurrentStreak + win) : 0);
    if (win && (statsCurrentStreak + win) > statsMaxStreak) {
      setStatsMaxStreak(statsMaxStreak + win);
    }
  }

  return (
    <div className="container" align="center">
        <Header className="header" 
          instructions={showInstructions} 
          silhouette={showSilhouette} 
          stats={showStats}
        />
        <br/>
        <div className="col-lg-10 appMain">
          <div className="appHeader">
            <i className="fa-solid fa-basketball fa-2x appLogo"></i>
            <h1 className="appTitleH1">Euroleague Wordle</h1>
          </div>
          <br/>
          <br/>
          <br/>
          <Form className="form" 
            handleSubmit = {handleSubmit}
            player = {player}
            handleChange = {handleChange}
            placeholder = {placeholder}
            handleBlur = {handleBlur}
            handleKeyDown = {handleKeyDown}
            disabled = {disabled}
            suggestions = {suggestions}
            cursor = {cursor}
            handleMouseDown = {handleMouseDown}
            handleMouseOver = {handleMouseOver}
          />
          <br/>
          <br/>
          {submit && guesses && (
            <div className="playersContainer">
              <Players players={guesses}/>
            </div>
          )}

          <Popup trigger={popupDisplay} setTrigger={setPopupDisplay}>
            {instructions ? (<Instructions popupContent={popupContent}/>) : ""}

            {silhouette ? (
              <Silhouette 
                urlPlayerPic={urlPlayerPic} 
                silhouette={silhouette} 
                popupContent={popupContent} 
              />) : ""}

            {gameOver ? (
              <Silhouette 
                urlPlayerPic={urlPlayerPic} 
                popupContent={popupContent} 
              />) : ""}

            {stats ? (<Stats popupContent={popupContent}/>) : ""}
        
          </Popup>
        </div>
        <Footer className="footer"/>
    </div>
  );
}
