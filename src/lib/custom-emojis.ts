export type CustomClayEmoji = {
  id: string;
  names: string[];
  imgUrl: string;
};

export const CUSTOM_EMOJIS: CustomClayEmoji[] = [
  { id: 'clay_laugh', names: ['laugh', 'lol', 'haha', 'funny'], imgUrl: '/emojis/clay/laugh.webp' },
  { id: 'clay_heart_eyes', names: ['heart eyes', 'love', 'crush', 'adore'], imgUrl: '/emojis/clay/heart_eyes.webp' },
  { id: 'clay_mind_blown', names: ['mind blown', 'wow', 'amazed'], imgUrl: '/emojis/clay/mind_blown.webp' },
  { id: 'clay_fire_hype', names: ['fire', 'lit', 'hype', 'awesome'], imgUrl: '/emojis/clay/fire_hype.webp' },
  { id: 'clay_party', names: ['party', 'celebrate', 'yay'], imgUrl: '/emojis/clay/party.webp' },
  { id: 'clay_shocked', names: ['shocked', 'omg', 'surprised'], imgUrl: '/emojis/clay/shocked.webp' },
  { id: 'clay_thinking', names: ['thinking', 'hmm', 'wonder'], imgUrl: '/emojis/clay/thinking.webp' },
  { id: 'clay_annoyed', names: ['annoyed', 'grumpy', 'meh'], imgUrl: '/emojis/clay/annoyed.webp' },
  { id: 'clay_crying', names: ['crying', 'sad', 'tears'], imgUrl: '/emojis/clay/crying.webp' },
  { id: 'clay_skull', names: ['skull', 'dead', 'lmao'], imgUrl: '/emojis/clay/skull.webp' },
  { id: 'clay_heart', names: ['heart', 'love'], imgUrl: '/emojis/clay/heart.webp' },
  { id: 'clay_trophy', names: ['trophy', 'win', 'champion'], imgUrl: '/emojis/clay/trophy.webp' },
  { id: 'clay_crown', names: ['crown', 'king', 'queen', 'royal'], imgUrl: '/emojis/clay/crown.webp' },
  { id: 'clay_gift_box', names: ['gift', 'present', 'box'], imgUrl: '/emojis/clay/gift_box.webp' },
  { id: 'clay_rocket', names: ['rocket', 'launch', 'space'], imgUrl: '/emojis/clay/rocket.webp' },
  { id: 'clay_car', names: ['car', 'drive', 'ride'], imgUrl: '/emojis/clay/car.webp' },
  { id: 'clay_airplane', names: ['airplane', 'plane', 'flight', 'travel'], imgUrl: '/emojis/clay/airplane.webp' },
  { id: 'clay_train', names: ['train', 'rail', 'subway'], imgUrl: '/emojis/clay/train.webp' },
  { id: 'clay_pizza', names: ['pizza', 'slice', 'food'], imgUrl: '/emojis/clay/pizza.webp' },
  { id: 'clay_burger', names: ['burger', 'cheeseburger', 'food'], imgUrl: '/emojis/clay/burger.webp' },
  { id: 'clay_donut', names: ['donut', 'sweet', 'dessert'], imgUrl: '/emojis/clay/donut.webp' },
  { id: 'clay_coffee', names: ['coffee', 'mug', 'cafe'], imgUrl: '/emojis/clay/coffee.webp' },
  { id: 'clay_cat', names: ['cat', 'kitty', 'meow'], imgUrl: '/emojis/clay/cat.webp' },
  { id: 'clay_dog', names: ['dog', 'puppy', 'woof'], imgUrl: '/emojis/clay/dog.webp' },
  { id: 'clay_frog', names: ['frog', 'toad', 'ribbit'], imgUrl: '/emojis/clay/frog.webp' },
  { id: 'clay_fox', names: ['fox', 'animal'], imgUrl: '/emojis/clay/fox.webp' },
  { id: 'clay_sun', names: ['sun', 'sunny', 'weather'], imgUrl: '/emojis/clay/sun.webp' },
  { id: 'clay_rain_cloud', names: ['rain', 'cloud', 'storm', 'weather'], imgUrl: '/emojis/clay/rain_cloud.webp' },
  { id: 'clay_lightning', names: ['lightning', 'zap', 'bolt'], imgUrl: '/emojis/clay/lightning.webp' },
  { id: 'clay_cactus', names: ['cactus', 'plant', 'desert'], imgUrl: '/emojis/clay/cactus.webp' },
  { id: 'clay_game_controller', names: ['game controller', 'gaming', 'play'], imgUrl: '/emojis/clay/game_controller.webp' },
  { id: 'clay_headphones', names: ['headphones', 'music', 'audio'], imgUrl: '/emojis/clay/headphones.webp' },
  { id: 'clay_lightbulb', names: ['lightbulb', 'idea', 'bright'], imgUrl: '/emojis/clay/lightbulb.webp' },
  { id: 'clay_camera', names: ['camera', 'photo', 'snap'], imgUrl: '/emojis/clay/camera.webp' }
];

export const CUSTOM_EMOJI_MAP: Record<string, CustomClayEmoji> = Object.fromEntries(
  CUSTOM_EMOJIS.map((emoji) => [emoji.id, emoji])
);
