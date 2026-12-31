import { useState } from "react";

import { preparePicture } from "../components/pictures/prepare-picture";
import { NEW_PICTURE } from "../models/stored-picture";

/** A picture in a form: `file` is missing for those already sent, which stay on the server. */
export interface ChosenPicture {
  /** What "pictureOrder" says about it. */
  entry: string;
  url: string;
  file?: File;
}

/** Its preview lives in the browser's memory until the page is left. */
export const newPicture = (file: File): ChosenPicture => ({ entry: NEW_PICTURE, url: URL.createObjectURL(file), file });

/** The pictures chosen in a form, up to `max`: added (each reduced first, preparePicture), taken away, put first. */
export function useChosenPictures(initial: () => ChosenPicture[], max: number) {
  const [pictures, setPictures] = useState(initial);
  const [state, setState] = useState<"ready" | "preparing" | "unreadable">("ready");

  async function add(files: File[]) {
    if (files.length === 0) return;
    setState("preparing");
    const ready = await Promise.allSettled(files.slice(0, max - pictures.length).map(preparePicture));
    const added = ready.flatMap((one) => (one.status === "fulfilled" ? [newPicture(one.value)] : []));
    setPictures((before) => [...before, ...added].slice(0, max));
    setState(added.length < ready.length ? "unreadable" : "ready");
  }

  return {
    pictures,
    preparing: state === "preparing",
    unreadable: state === "unreadable",
    add,
    remove: (picture: ChosenPicture) => setPictures((before) => before.filter((one) => one !== picture)),
    putFirst: (picture: ChosenPicture) => setPictures((before) => [picture, ...before.filter((one) => one !== picture)]),
  };
}
