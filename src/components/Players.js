import React, { useEffect, useRef, useState } from "react";
import {CSSTransition} from "react-transition-group";
import {CellContainer} from './CellContainer';

export const Players = ({players}) => {
  const nodeRef = useRef(null);
  const [fade, setFade] = useState(true);

  useEffect(() => {
    setFade(true);

    const scrollToBottom = async () => {
      var element = document.getElementById("tableBody");
      element.scrollTop = element.scrollHeight;
    }
    scrollToBottom();
  }, [players]);

    const PlayerRow = (player,index) => {
        const playerPicUrl = player.imageUrl || `${process.env.PUBLIC_URL}/basketball-solid.svg`;

        return (
            <tr key = {index}>
                <CellContainer key={"name_" + player.name} ptimeout={300} pindex={index} pclass="fade" ptableclass={"cell cellLong " + (player.nameStatus)}>
                    <div>
                      <div className="cellValue">
                        {player.name}
                      </div>
                    </div>
                </CellContainer>
                <CellContainer key={"team_" + player.team} ptimeout={400} pindex={index} pclass="fade2" ptableclass={"cell cellShort " + (player.teamStatus)}>
                  <div>
                    <div className="cellValue">
                      {player.team}
                    </div>
                  </div>
                </CellContainer>
                <CellContainer key={"nationality_" + player.nationality} ptimeout={500} pindex={index} pclass="fade3" ptableclass={"cell cellShort " + (player.nationalityStatus)}>
                  <div>
                    <div className="cellValue">
                      {player.nationality}
                    </div>
                  </div>
                </CellContainer>
                <CellContainer key={"pos_" + player.pos} ptimeout={700} pindex={index} pclass="fade5" ptableclass={"cell cellShort " + (player.posStatus)}>
                  <div>
                    <div className="cellValue">
                      {player.pos}
                    </div>
                  </div>                    
                </CellContainer>
                <CellContainer key={"height_" + player.heightCm} ptimeout={800} pindex={index} pclass="fade6" ptableclass={"cell cellShort " + (player.heightStatus)}>
                  <div className="cellDirection">
                    <div className="cellValue">
                      {player.heightDisplay || "—"}
                    </div>
                    <div className="cellArrow">
                      {player.heightDirection}
                    </div>
                  </div>
                </CellContainer>
                <CellContainer key={"age_" + player.age} ptimeout={900} pindex={index} pclass="fade7" ptableclass={"cell cellShort " + (player.ageStatus)}>
                  <div className="cellDirection">
                    <div className="cellValue">
                      {player.age}
                    </div>
                    <div className="cellArrow">
                      {player.ageDirection}
                    </div>
                  </div>
                </CellContainer>
                <CellContainer key={"jersey_" + player.jersey} ptimeout={1000} pindex={index} pclass="fade8" ptableclass={"cell cellShort " + (player.jerseyStatus)}>
                  <div className="cellDirection">
                    <div className="cellValue">
                      {player.jersey}
                    </div>
                    <div className="cellArrow">
                      {player.jerseyDirection}
                    </div>
                  </div>
                </CellContainer>
                <CellContainer key={"silhouette_" + player.playerId} ptimeout={1100} pindex={index} pclass="fade9" ptableclass={"cell cellShort cellSilhouette " + (player.silhouetteStatus)}>
                  <div>
                    <img className="cellPlayerPic silhouette" src={playerPicUrl} alt={`Silhouette of ${player.name}`}></img>
                  </div>
                </CellContainer>
            </tr>
          )
      }

      const PlayerTable = players.map((play, index) => PlayerRow(play, index))

      const tableHeader = 
        <CSSTransition 
          in={fade}
          nodeRef={nodeRef}
          appear={true}
          timeout={300}
          classNames="fade"
        >
          <thead ref={nodeRef} className="cellHeaderHead">
              <tr className="cellHeaderRow">
                  <th className="cellHeader cellHeaderLong"></th>
                  <th className="cellHeader">TEAM</th>
                  <th className="cellHeader">NAT</th>
                  <th className="cellHeader">POS</th>
                  <th className="cellHeader">HT</th>
                  <th className="cellHeader">AGE</th>
                  <th className="cellHeader">#</th>
                  <th className="cellHeader">SIL</th>
              </tr>
          </thead>
        </CSSTransition>
    
    return (
        <table>
            {tableHeader}
            <tbody id="tableBody">
                {PlayerTable}
            </tbody>
        </table>
    )
}
