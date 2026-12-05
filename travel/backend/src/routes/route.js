import express from 'express';

const router = express.Router();

function distanceKm(lat1, lon1, lat2, lon2) {

  const R = 6371;

  const dLat =
    (lat2 - lat1) * Math.PI / 180;

  const dLon =
    (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;

  const c =
    2 * Math.atan2(
      Math.sqrt(a),
      Math.sqrt(1 - a)
    );

  return R * c;
}


router.post('/calculate', (req, res) => {

  try {

    const places = Array.isArray(req.body.places)
      ? req.body.places
      : [];


    if (places.length < 2) {

      return res.status(400).json({
        error: 'At least 2 places are required.'
      });

    }


    let totalDistance = 0;

    const legs = [];


    for (
      let i = 0;
      i < places.length - 1;
      i++
    ) {

      const from = places[i];
      const to = places[i + 1];


      const distance = distanceKm(
        Number(from.lat),
        Number(from.lng),
        Number(to.lat),
        Number(to.lng)
      );


      totalDistance += distance;


      legs.push({
        from: from.name,
        to: to.name,
        distance: Number(distance.toFixed(2))
      });

    }


    const totalTime =
      (totalDistance / 40) * 60;


    const mileage = 15;
    const fuelPrice = 105;


    const fuelCost =
      (totalDistance / mileage) *
      fuelPrice;


    res.json({

      success: true,

      totalDistance:
        Number(totalDistance.toFixed(2)),

      totalTime:
        Math.round(totalTime),

      fuelCost:
        Math.round(fuelCost),

      legs

    });

  } catch (error) {

    console.error(
      'Route calculation error:',
      error
    );

    res.status(500).json({
      error: 'Route calculation failed.'
    });

  }

});


export default router;