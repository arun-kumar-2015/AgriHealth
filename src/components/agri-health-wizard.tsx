"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Upload, Leaf, FlaskConical, Bug, Info, Camera, RefreshCw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { PlaceHolderImages } from "@/lib/placeholder-images";
import type { AgriHealthResult } from "@/lib/types";
import { detectDiseaseAndSuggest, identifyCropFromImage } from "@/lib/actions";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";


const formSchema = z.object({
  crop: z.string().min(2, { message: "Crop type is required." }),
  availableResources: z.string().min(10, { message: "Please describe available resources." }),
  image: z
    .any()
    .refine((files) => files?.length === 1, "Image is required.")
    .refine((files) => files?.[0]?.size <= 5000000, `Max file size is 5MB.`)
    .refine(
      (files) => ["image/jpeg", "image/png", "image/webp"].includes(files?.[0]?.type),
      "Only .jpg, .png, and .webp formats are supported."
    ),
});

type FormValues = z.infer<typeof formSchema>;

export default function AgriHealthWizard() {
  const [result, setResult] = useState<AgriHealthResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isIdentifyingCrop, setIsIdentifyingCrop] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [mode, setMode] = useState<"upload" | "camera">("upload");
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const { toast } = useToast();

  const placeholderImage = PlaceHolderImages.find(p => p.id === 'image-upload-placeholder');

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      crop: "",
      availableResources: "",
      image: undefined,
    },
  });

  useEffect(() => {
    const stopCamera = () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach((track) => track.stop());
        videoRef.current.srcObject = null;
      }
    };

    const startCamera = async () => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        console.error("Camera not supported on this browser.");
        setHasCameraPermission(false);
        toast({
          variant: "destructive",
          title: "Camera Not Supported",
          description: "Your browser does not support camera access.",
        });
        return;
      }

      stopCamera();
      setHasCameraPermission(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facingMode } });
        setHasCameraPermission(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error("Error accessing camera:", error);
        setHasCameraPermission(false);
        toast({
          variant: "destructive",
          title: "Camera Access Denied",
          description: "Please enable camera permissions in your browser settings.",
        });
      }
    };

    if (mode === 'camera') {
      startCamera();
    } else {
      stopCamera();
    }

    return () => {
      stopCamera();
    };
  }, [mode, toast, facingMode]);

  const autofillFormFromImage = async (file: File) => {
    setIsIdentifyingCrop(true);
    form.setValue("crop", "");
    form.setValue("availableResources", "");
    
    const formData = new FormData();
    formData.append("image", file);
    
    const { data, error } = await identifyCropFromImage(formData);
    
    if (error || !data) {
        toast({
            variant: "destructive",
            title: "Could Not Identify Crop",
            description: error || "Failed to determine the crop type from the image.",
        });
    } else {
        form.setValue("crop", data.crop, { shouldValidate: true });
        form.setValue("availableResources", "Standard budget and equipment for a small farm.", { shouldValidate: true });
        toast({
            title: "Crop Identified!",
            description: `We've autofilled the form with the detected crop: ${data.crop}.`,
        });
    }
    
    setIsIdentifyingCrop(false);
  };


  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      form.setValue("image", event.target.files);
      autofillFormFromImage(file);
    }
  };

  const handleCapture = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const context = canvas.getContext("2d");
      context?.drawImage(video, 0, 0, video.videoWidth, video.videoHeight);
      
      const dataUrl = canvas.toDataURL("image/webp");
      setImagePreview(dataUrl);

      canvas.toBlob((blob) => {
        if (blob) {
          const file = new File([blob], "capture.webp", { type: "image/webp" });
          const dataTransfer = new DataTransfer();
          dataTransfer.items.add(file);
          form.setValue("image", dataTransfer.files);
          autofillFormFromImage(file);
        }
      }, "image/webp");

      setMode("upload"); // Switch back to show preview
    }
  };
  
  const handleFlipCamera = () => {
    setFacingMode(prev => prev === 'environment' ? 'user' : 'environment');
  };

  const onSubmit = async (values: FormValues) => {
    setIsLoading(true);
    setResult(null);

    const formData = new FormData();
    formData.append("crop", values.crop);
    formData.append("availableResources", values.availableResources);
    formData.append("image", values.image[0]);

    const { data, error } = await detectDiseaseAndSuggest(formData);

    if (error || !data) {
      toast({
        variant: "destructive",
        title: "An error occurred",
        description: error || "Failed to analyze the image. Please try again.",
      });
    } else {
      setResult(data);
    }
    
    setIsLoading(false);
  };

  return (
    <div className="container py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        <Card>
          <CardHeader>
            <CardTitle className="font-headline text-2xl">Analyze Your Crop</CardTitle>
            <CardDescription>Upload an image of a plant leaf or use your camera.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                 <div className="flex gap-2 items-center">
                    <Button type="button" variant={mode === 'upload' ? 'default' : 'outline'} onClick={() => setMode('upload')} className="flex-1">
                      <Upload className="mr-2 h-4 w-4" /> Upload
                    </Button>
                    <Button type="button" variant={mode === 'camera' ? 'default' : 'outline'} onClick={() => setMode('camera')} className="flex-1">
                      <Camera className="mr-2 h-4 w-4" /> Camera
                    </Button>
                    {mode === 'camera' && (
                      <Button type="button" variant="outline" size="icon" onClick={handleFlipCamera} title="Flip camera">
                        <RefreshCw className="h-4 w-4" />
                      </Button>
                    )}
                  </div>

                <FormField
                  control={form.control}
                  name="image"
                  render={() => (
                    <FormItem>
                      <FormLabel>Crop Image</FormLabel>
                      <FormControl>
                        <div>
                          {mode === 'upload' && (
                            <div className="relative w-full aspect-[4/3] rounded-lg border-2 border-dashed border-muted-foreground/50 flex flex-col justify-center items-center text-center cursor-pointer hover:bg-accent/20 transition-colors"
                              onClick={() => fileInputRef.current?.click()}>
                              {imagePreview ? (
                                <Image src={imagePreview} alt="Image preview" fill className="rounded-lg object-cover" />
                              ) : (
                                <div className="flex flex-col items-center">
                                  {placeholderImage && <Image data-ai-hint={placeholderImage.imageHint} src={placeholderImage.imageUrl} alt="Upload placeholder" width={800} height={600} className="absolute inset-0 w-full h-full object-cover rounded-lg opacity-10" />}
                                  <Upload className="h-12 w-12 text-muted-foreground mb-2" />
                                  <p className="text-muted-foreground">Click to upload or drag & drop</p>
                                  <p className="text-xs text-muted-foreground/80">PNG, JPG, WEBP up to 5MB</p>
                                </div>
                              )}
                              <Input
                                ref={fileInputRef}
                                type="file"
                                accept="image/png, image/jpeg, image/webp"
                                className="hidden"
                                onChange={handleImageChange}
                              />
                            </div>
                          )}
                          {mode === 'camera' && (
                            <div className="space-y-4">
                              <div className="w-full aspect-[4/3] rounded-lg border bg-card flex flex-col justify-center items-center text-center overflow-hidden relative">
                                  <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                                  {hasCameraPermission === false && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 p-4">
                                      <Alert variant="destructive">
                                        <AlertTitle>Camera Access Required</AlertTitle>
                                        <AlertDescription>
                                          Please allow camera access to use this feature.
                                        </AlertDescription>
                                      </Alert>
                                    </div>
                                  )}
                                  {hasCameraPermission === null && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                        <Loader2 className="h-8 w-8 animate-spin text-white"/>
                                    </div>
                                  )}
                              </div>
                              <Button type="button" onClick={handleCapture} disabled={!hasCameraPermission || isLoading} className="w-full">
                                <Camera className="mr-2 h-4 w-4" /> Capture Photo
                              </Button>
                            </div>
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="crop"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Crop Type</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Input 
                            placeholder="Auto-filled after image selection" 
                            {...field} 
                            readOnly={isIdentifyingCrop}
                          />
                          {isIdentifyingCrop && (
                            <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin" />
                          )}
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="availableResources"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Available Resources</FormLabel>
                      <FormControl>
                        <Textarea 
                          placeholder="Auto-filled after image selection" 
                          {...field} 
                          readOnly={isIdentifyingCrop}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={isLoading || isIdentifyingCrop} size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Leaf className="mr-2 h-4 w-4" />
                  )}
                  {isLoading ? 'Analyzing...' : 'Detect Disease'}
                </Button>
              </form>
            </Form>
            <canvas ref={canvasRef} className="hidden" />
          </CardContent>
        </Card>
        
        <div className="sticky top-24">
          <Card className="min-h-[60vh]">
            <CardHeader>
              <CardTitle className="font-headline text-2xl">Analysis Results</CardTitle>
              <CardDescription>Recommendations will appear here after analysis.</CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading && (
                <div className="space-y-4">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-24 w-full" />
                  <Skeleton className="h-16 w-full" />
                </div>
              )}
              {!isLoading && !result && (
                <div className="flex flex-col items-center justify-center h-full min-h-[40vh] text-center text-muted-foreground">
                  <Leaf className="h-16 w-16 mb-4" />
                  <p>Your crop health analysis is just a click away.</p>
                </div>
              )}
              {result && (
                <Accordion type="single" collapsible defaultValue="disease-details" className="w-full">
                  <AccordionItem value="disease-details">
                    <AccordionTrigger className="text-lg font-semibold"><Info className="mr-2 text-primary h-5 w-5" />Disease Details</AccordionTrigger>
                    <AccordionContent className="space-y-4 px-1">
                      <h3 className="font-bold text-xl text-destructive-foreground/90">{result.diseaseInfo.name}</h3>
                      <div>
                        <h4 className="font-semibold mb-1">Symptoms</h4>
                        <p className="text-muted-foreground">{result.diseaseInfo.symptoms}</p>
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">Possible Causes</h4>
                        <p className="text-muted-foreground">{result.diseaseInfo.possibleCauses}</p>
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="fertilizer">
                    <AccordionTrigger className="text-lg font-semibold"><FlaskConical className="mr-2 text-primary h-5 w-5" />Fertilizer Recommendations</AccordionTrigger>
                    <AccordionContent className="space-y-4 px-1">
                      {result.recommendations.fertilizerRecommendations?.length > 0 ? (
                        result.recommendations.fertilizerRecommendations.map((rec, index) => (
                          <div key={index} className="flex flex-col sm:flex-row gap-4 p-4 rounded-lg border bg-card">
                            <div className="sm:w-1/3 md:w-1/4 flex-shrink-0">
                                <Image
                                src={rec.imageUrl}
                                alt={rec.name}
                                width={120}
                                height={90}
                                data-ai-hint={rec.imageHint}
                                className="rounded-md object-cover w-full aspect-[4/3]"
                                />
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-semibold text-card-foreground">{rec.name}</h4>
                                <p className="text-muted-foreground text-sm">{rec.description}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-muted-foreground">No fertilizer recommendations available.</p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="pesticide">
                    <AccordionTrigger className="text-lg font-semibold"><Bug className="mr-2 text-primary h-5 w-5" />Pesticide Recommendations</AccordionTrigger>
                    <AccordionContent className="space-y-4 px-1">
                      {result.recommendations.pesticideRecommendations?.length > 0 ? (
                        result.recommendations.pesticideRecommendations.map((rec, index) => (
                          <div key={index} className="flex flex-col sm:flex-row gap-4 p-4 rounded-lg border bg-card">
                            <div className="sm:w-1/3 md:w-1/4 flex-shrink-0">
                                <Image
                                src={rec.imageUrl}
                                alt={rec.name}
                                width={120}
                                height={90}
                                data-ai-hint={rec.imageHint}
                                className="rounded-md object-cover w-full aspect-[4/3]"
                                />
                            </div>
                            <div className="space-y-1">
                                <h4 className="font-semibold text-card-foreground">{rec.name}</h4>
                                <p className="text-muted-foreground text-sm">{rec.description}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-muted-foreground">No pesticide recommendations available.</p>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                  {result.recommendations.additionalNotes && (
                    <AccordionItem value="notes">
                      <AccordionTrigger className="text-lg font-semibold">Additional Notes</AccordionTrigger>
                      <AccordionContent className="text-muted-foreground px-1 whitespace-pre-line">
                        {result.recommendations.additionalNotes}
                      </AccordionContent>
                    </AccordionItem>
                  )}
                </Accordion>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
