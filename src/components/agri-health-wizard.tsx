"use client";

import { useState, useRef } from "react";
import Image from "next/image";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Upload, Leaf, FlaskConical, Bug, Info } from "lucide-react";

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
import { detectDiseaseAndSuggest } from "@/lib/actions";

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
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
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

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
      form.setValue("image", event.target.files);
    }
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
            <CardDescription>Upload an image of a plant leaf and fill in the details below.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="image"
                  render={() => (
                    <FormItem>
                      <FormLabel>Crop Image</FormLabel>
                      <FormControl>
                        <div className="relative w-full aspect-[4/3] rounded-lg border-2 border-dashed border-muted-foreground/50 flex flex-col justify-center items-center text-center cursor-pointer hover:bg-accent/20 transition-colors"
                          onClick={() => fileInputRef.current?.click()}>
                          {imagePreview ? (
                            <Image src={imagePreview} alt="Image preview" layout="fill" objectFit="cover" className="rounded-lg" />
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
                        <Input placeholder="e.g., Tomato, Potato, Wheat" {...field} />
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
                        <Textarea placeholder="e.g., Budget for pesticides, standard spraying equipment" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={isLoading} size="lg" className="w-full bg-accent text-accent-foreground hover:bg-accent/90">
                  {isLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Leaf className="mr-2 h-4 w-4" />
                  )}
                  {isLoading ? 'Analyzing...' : 'Detect Disease'}
                </Button>
              </form>
            </Form>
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
                    <AccordionContent className="text-muted-foreground px-1 whitespace-pre-line">
                      {result.recommendations.fertilizerRecommendations}
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="pesticide">
                    <AccordionTrigger className="text-lg font-semibold"><Bug className="mr-2 text-primary h-5 w-5" />Pesticide Recommendations</AccordionTrigger>
                    <AccordionContent className="text-muted-foreground px-1 whitespace-pre-line">
                      {result.recommendations.pesticideRecommendations}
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
