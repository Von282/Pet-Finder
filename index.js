import express, { response } from "express";
import bodyParser from "body-parser";
import axios from "axios";
import env from "dotenv";

const app = express();
const port = 3000;
env.config();

app.use(express.static("public"));
app.use(bodyParser.urlencoded({ extended: true }));

const apiKey = process.env.API_KEY;
const config = {
  headers: {
    "x-api-key": apiKey,
  },
};

function filterOps(options, size, temper) {
  let temperStr;
  if (temper) {
    //turn user input into a string to work with. If not empty
    temperStr = temper.toString();
  } else {
    temperStr = "";
  }

  let temperArr = temperStr.split(","); //removes commas and puts the rest into array
  let addItem = false; //Decides if item should be added
  let correctSize = false; //Decides if item should be added
  let sizeOfBreed; //Decides if item should be added

  const selectChoices = options.map((item) => {
    //getting the required values from options array
    let itemStr = item.temper;
    let { imperial: breedSize } = item.weight;

    if (breedSize.length > 10) {
      breedSize = breedSize.slice(5);
      breedSize = breedSize.substring(0, breedSize.indexOf(";"));
    }
    let lowerRange = breedSize.substring(0, breedSize.indexOf("-"));
    let upperRange = breedSize.slice(breedSize.indexOf("-") + 1);

    //Size of breed check
    if (lowerRange <= 10 || upperRange <= 30) {
      sizeOfBreed = "Small";
      correctSize = true;
    } else if (lowerRange >= 20 && upperRange <= 65) {
      sizeOfBreed = "Medium";
      correctSize = true;
    } else if (lowerRange > 60 && upperRange <= 105) {
      sizeOfBreed = "Large";
      correctSize = true;
    } else if (lowerRange >= 100) {
      sizeOfBreed = "Giant";
      correctSize = true;
    } else {
      sizeOfBreed = "Large";
      correctSize = true;
    }

    if (temper) {
      //checks to see if temper was empty. Used to narrow down the breed choices.
      for (let i = 0; i < temperArr.length; i++) {
        if (itemStr.includes(temperArr[i])) {
          addItem = true;
          break;
        }
      }
    } else {
      addItem = true;
    }

    //Adds spaces to the temperment string
    itemStr.forEach((element, index) => {
      itemStr[index] = " " + element;
    });

    //Decides if the processed information should be added to selectChoices
    if (addItem && correctSize && sizeOfBreed == size) {
      addItem = false;
      correctSize = false;
      return item;
    } else {
      return null;
    }
  });

  //remove empty items from array
  const newData = selectChoices.filter((item) => item !== null);
  const finalData = [...new Set(newData)];
  return finalData;
}

function removeChar(str) {
  let newArr = str.split(",").map((item) => item.trim());
  return newArr;
}

app.get("/", (req, res) => {
  res.render("index.ejs");
});

app.post("/", async (req, res) => {
  const { size, temper } = req.body;
  let apiRes;

  try {
    //Get api response
    const response = await axios.get(
      "https://api.thedogapi.com/v1/breeds",
      config,
    );
    const apiArr = response.data;

    apiRes = apiArr.map((data) => {
      let temperArr = removeChar(data.temperament); //Function returns a string free of commas and white spaces
      return {
        name: data.name,
        weight: data.weight,
        height: data.height,
        temper: temperArr,
        origin: data.origin,
        life: data.life_span,
        url: data.image.url,
      };
    });
  } catch (err) {
    console.log(err);
  }

  //Loop through result.temper arr to find the matches with input temper and add the whole obj to a new arr
  let breedData = filterOps(apiRes, size, temper);
  let midPoint = Math.floor(breedData.length / 2);

  res.render("index.ejs", { info: breedData, midpoint: midPoint });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
