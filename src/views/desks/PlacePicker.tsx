import { useMemo, useState } from 'react';
import { CITIES, type Place } from '../../demo/cities.ts';
import { LiveMap, type MapPin } from '../../map/LiveMap.tsx';

const AROUND_DEGREES = 0.006; // about 650 metres

// Two corners, so the map shows the streets around a place and not only the place.
const around = ({ lat, lng }: Place): Place[] => [
  { lat: lat - AROUND_DEGREES, lng: lng - AROUND_DEGREES },
  { lat: lat + AROUND_DEGREES, lng: lng + AROUND_DEGREES },
];

const NOWHERE_ELSE: Place[] = [];

type Props = {
  place: Place;
  pins: MapPin[];
  onPick: (place: Place) => void;
  // Without the buttons for cities, the place can only be moved on the map.
  hasCities?: boolean;
  // More places that must be in the picture. Keep the same list while nothing changes, or the map moves each time.
  alsoVisible?: Place[];
};

// Chooses a place with a click on the map. The buttons work without a map and without a mouse.
export function PlacePicker({ place, pins, onPick, hasCities = false, alsoVisible = NOWHERE_ELSE }: Props) {
  // The camera moves only after a button. After a click on the map, the place is in view anyway.
  const [centre, setCentre] = useState(place);
  const [problem, setProblem] = useState<string | null>(null);
  const focus = useMemo(() => [...around(centre), ...alsoVisible], [centre, alsoVisible]);

  const jumpTo = (chosen: Place) => {
    setProblem(null);
    setCentre({ ...chosen }); // a new object, so the map moves even if this is the same place again
    onPick(chosen);
  };
  const findOwnPosition = () => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => jumpTo({ lat: coords.latitude, lng: coords.longitude }),
      () => setProblem('Your position is not available. Click on the map instead.'),
    );
  };

  return (
    <div>
      {hasCities && (
        <div className="mb-3 flex flex-wrap gap-2" role="group" aria-label="Start in">
          {CITIES.map(({ id, name, restaurant }) => (
            <PlaceButton key={id} label={name} onPress={() => jumpTo(restaurant.place)} />
          ))}
          <PlaceButton label="Where I am" onPress={findOwnPosition} />
        </div>
      )}
      {problem && <p role="alert" className="mb-3 font-semibold">{problem}</p>}
      <div className="relative h-72 overflow-clip rounded-2xl bg-ground text-ink" aria-label="Map" role="group">
        <LiveMap
          pins={pins}
          focus={focus}
          onPick={onPick}
          sketch={<p className="absolute inset-0 grid place-items-center p-6 text-center text-quiet">Loading the map. If it does not appear, this browser cannot show it.</p>}
        />
      </div>
    </div>
  );
}

function PlaceButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <button type="button" className="min-h-11 rounded-full bg-blush px-4 font-semibold text-tomato-deep hover:brightness-95" onClick={onPress}>
      {label}
    </button>
  );
}
